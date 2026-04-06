import {
	CREDIT_PACKS,
	SUBSCRIPTION_PLANS,
	type UserProfile,
} from "@framly/shared";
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

		const { error: updateError } = await this.fastify.supabase
			.from("profiles")
			.update({ stripe_customer_id: customer.id })
			.eq("id", userId);

		if (updateError) throw updateError;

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
		isSubscription: boolean,
	): Promise<string> {
		const normalizedPriceId = isSubscription
			? this.getAllowedSubscriptionPriceId(priceId)
			: this.getAllowedCreditPackId(priceId);
		const successUrl = `${this.fastify.config.FRONTEND_URL}/settings/pricing?success=true`;
		const cancelUrl = `${this.fastify.config.FRONTEND_URL}/settings/pricing?canceled=true`;

		const session = isSubscription
			? await this.stripe.checkout.sessions.create({
					customer: customerId,
					line_items: [{ price: normalizedPriceId, quantity: 1 }],
					mode: "subscription",
					allow_promotion_codes: true,
					success_url: successUrl,
					cancel_url: cancelUrl,
					metadata: {
						user_id: userId,
						checkout_type: "subscription",
					},
					subscription_data: {
						metadata: { user_id: userId },
					},
				})
			: await this.createCreditPackCheckoutSession(
					customerId,
					normalizedPriceId,
					userId,
				);

		if (!session.url) {
			throw new Error("URL Stripe introuvable");
		}

		return session.url;
	}

	private async createCreditPackCheckoutSession(
		customerId: string,
		packId: string,
		userId: string,
	) {
		const pack = CREDIT_PACKS.find((item) => item.id === packId);

		if (!pack) {
			throw new Error(`Credit pack introuvable: ${packId}`);
		}

		return this.stripe.checkout.sessions.create({
			customer: customerId,
			mode: "payment",
			allow_promotion_codes: true,
			line_items: [
				{
					price_data: {
						currency: "eur",
						unit_amount: pack.priceCents,
						product_data: {
							name: `${pack.credits} credits`,
							description: `${pack.credits} credits video`,
						},
					},
					quantity: 1,
				},
			],
			success_url: `${this.fastify.config.FRONTEND_URL}/settings/pricing?success=true`,
			cancel_url: `${this.fastify.config.FRONTEND_URL}/settings/pricing?canceled=true`,
			metadata: {
				user_id: userId,
				checkout_type: "credit_pack",
				credit_pack_id: pack.id,
				credits_amount: String(pack.credits),
			},
		});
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

	private getAllowedSubscriptionPriceId(priceId: string): string {
		const plan = SUBSCRIPTION_PLANS.find(
			(subscriptionPlan) => subscriptionPlan.stripePriceId === priceId,
		);

		if (!plan) {
			throw Object.assign(new Error("Abonnement Stripe invalide"), {
				statusCode: 400,
			});
		}

		return plan.stripePriceId;
	}

	private getAllowedCreditPackId(packId: string): string {
		const pack = CREDIT_PACKS.find((creditPack) => creditPack.id === packId);

		if (!pack) {
			throw Object.assign(new Error("Pack de crédits invalide"), {
				statusCode: 400,
			});
		}

		return pack.id;
	}
}
