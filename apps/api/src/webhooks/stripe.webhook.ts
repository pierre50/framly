import { SUBSCRIPTION_PLANS } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import Stripe from "stripe";

export async function stripeWebhook(fastify: FastifyInstance) {
	const stripe = new Stripe(fastify.config.STRIPE_SECRET_KEY);

	fastify.addContentTypeParser(
		"application/json",
		{ parseAs: "buffer" },
		(_req, body, done) => {
			done(null, body);
		},
	);

	const getUserByCustomerId = async (
		customerId: string | Stripe.Customer | Stripe.DeletedCustomer,
	) => {
		if (!customerId) return null;

		const { data: profiles } = await fastify.supabase
			.from("profiles")
			.select("id")
			.eq("stripe_customer_id", customerId);

		return profiles?.[0]?.id ?? null;
	};

	const updateProfile = async (
		userId: string,
		planType: "pro" | "free",
		subscriptionStatus: string,
	) => {
		await fastify.supabase
			.from("profiles")
			.update({ plan_type: planType, subscription_status: subscriptionStatus })
			.eq("id", userId);

		fastify.log.info(
			`✅ Utilisateur ${userId} — plan: ${planType}, status: ${subscriptionStatus}`,
		);
	};

	fastify.post("/stripe", async (request, reply) => {
		const sig = request.headers["stripe-signature"] as string;
		const webhookSecret = fastify.config.STRIPE_WEBHOOK_SECRET;

		if (!sig) {
			fastify.log.error("❌ Signature Stripe manquante");
			return reply.status(400).send("Webhook Error: No signature");
		}

		let event: Stripe.Event;

		try {
			event = stripe.webhooks.constructEvent(
				request.body as Buffer,
				sig,
				webhookSecret,
			);
		} catch (err) {
			const message = err instanceof Error ? err.message : "Signature invalide";
			fastify.log.error(`❌ Webhook Signature Error: ${message}`);
			return reply.status(400).send(`Webhook Error: ${message}`);
		}

		try {
			switch (event.type) {
				case "customer.subscription.created":
				case "customer.subscription.updated": {
					const subscription = event.data.object as Stripe.Subscription;
					const userId = await getUserByCustomerId(subscription.customer);

					if (!userId) {
						fastify.log.warn(
							`⚠️ Customer Stripe ${subscription.customer} non trouvé`,
						);
						break;
					}

					// Abonnement effectivement annulé (fin de période atteinte)
					if (subscription.status === "canceled") {
						await updateProfile(userId, "free", "canceled");
						break;
					}

					// Abonnement actif ou en cours — cancel_at_period_end ne downgrade pas immédiatement
					const priceId = subscription.items.data[0]?.price.id;
					const planType = SUBSCRIPTION_PLANS.some(
						(p) => p.stripePriceId === priceId,
					)
						? "pro"
						: "free";

					await updateProfile(userId, planType, subscription.status);
					break;
				}

				case "customer.subscription.deleted": {
					const subscription = event.data.object as Stripe.Subscription;
					const userId = await getUserByCustomerId(subscription.customer);

					if (!userId) {
						fastify.log.warn(
							`⚠️ Customer Stripe ${subscription.customer} non trouvé`,
						);
						break;
					}

					await updateProfile(userId, "free", "canceled");
					break;
				}

				case "invoice.payment_failed": {
					const invoice = event.data.object as Stripe.Invoice;
					if (!invoice.customer) {
						fastify.log.warn(
							`⚠️ Customer Stripe ${invoice.customer} non trouvé`,
						);
						break;
					}

					const userId = await getUserByCustomerId(invoice.customer);

					if (!userId) {
						fastify.log.warn(
							`⚠️ Customer Stripe ${invoice.customer} non trouvé`,
						);
						break;
					}

					await fastify.supabase
						.from("profiles")
						.update({ subscription_status: "past_due" })
						.eq("id", userId);

					fastify.log.info(`⚠️ Paiement échoué pour ${userId} → past_due`);
					break;
				}

				default:
					fastify.log.info(`ℹ️ Événement Stripe reçu: ${event.type}`);
			}
		} catch (error) {
			fastify.log.error(`❌ Erreur webhook: ${error}`);
			return reply.status(500).send("DB Error");
		}

		return reply.status(200).send({ received: true });
	});
}
