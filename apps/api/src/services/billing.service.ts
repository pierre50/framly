import type { UserProfile } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import Stripe from "stripe";
import { mapToCamel } from "@/utils/mapping";

export class BillingService {
	private stripe: Stripe;

	constructor(private fastify: FastifyInstance) {
		this.stripe = new Stripe(this.fastify.config.STRIPE_SECRET_KEY);
	}

	/**
	 * Récupérer le profil de facturation (plan + stripe customer)
	 */
	async getBillingProfile(userId: string) {
		const { data: profile, error } = await this.fastify.supabase
			.from("profiles")
			.select("id, plan_type, stripe_customer_id, subscription_status")
			.eq("id", userId)
			.single();

		if (error) throw error;
		return mapToCamel<UserProfile>(profile);
	}

	/**
	 * Créer ou récupérer un customer Stripe
	 */
	async getOrCreateCustomer(userId: string, email: string): Promise<string> {
		const profile = await this.getBillingProfile(userId);

		if (profile.stripeCustomerId) {
			try {
				const customer = await this.stripe.customers.retrieve(
					profile.stripeCustomerId,
				);
				if (!customer.deleted) return profile.stripeCustomerId;
			} catch {
				this.fastify.log.warn(
					`⚠️ Customer Stripe ${profile.stripeCustomerId} introuvable pour ${userId} — recréation`,
				);
			}
		}

		const customer = await this.stripe.customers.create({
			email,
			metadata: { user_id: userId },
		});

		await this.fastify.supabase
			.from("profiles")
			.update({ stripe_customer_id: customer.id })
			.eq("id", userId);

		this.fastify.log.info(
			`✅ Customer Stripe ${customer.id} créé pour ${userId}`,
		);

		return customer.id;
	}

	/**
	 * Créer une session de checkout Stripe
	 */
	async createCheckoutSession(
		customerId: string,
		priceId: string,
		userId: string,
	): Promise<string> {
		const session = await this.stripe.checkout.sessions.create({
			customer: customerId,
			line_items: [{ price: priceId, quantity: 1 }],
			mode: "subscription",
			allow_promotion_codes: true,
			success_url: `${this.fastify.config.FRONTEND_URL}/settings/pricing?success=true`,
			cancel_url: `${this.fastify.config.FRONTEND_URL}/settings/pricing?canceled=true`,
			metadata: { user_id: userId },
			subscription_data: {
				metadata: { user_id: userId },
			},
		});

		return session.url!;
	}

	/**
	 * Créer une session de portail client Stripe
	 */
	async createPortalSession(customerId: string): Promise<string> {
		const session = await this.stripe.billingPortal.sessions.create({
			customer: customerId,
			return_url: `${this.fastify.config.FRONTEND_URL}/settings/pricing`,
		});

		return session.url;
	}

	/**
	 * Récupérer l'historique des factures Stripe
	 */
	async getInvoiceHistory(stripeCustomerId: string) {
		const invoices = await this.stripe.invoices.list({
			customer: stripeCustomerId,
			limit: 20,
		});

		return invoices.data;
	}

	/**
	 * Annuler tous les abonnements actifs d'un customer
	 */
	async cancelActiveSubscriptions(customerId: string): Promise<void> {
		const subscriptions = await this.stripe.subscriptions.list({
			customer: customerId,
		});

		for (const sub of subscriptions.data) {
			await this.stripe.subscriptions.update(sub.id, {
				cancel_at_period_end: true,
			});
		}
	}
}
