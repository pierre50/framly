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

	const grantPurchasedCredits = async (
		userId: string,
		creditsAmount: number,
		stripePaymentIntentId: string,
	) => {
		const { data: existingTransaction } = await fastify.supabase
			.from("credit_transactions")
			.select("id")
			.eq("stripe_payment_intent_id", stripePaymentIntentId)
			.maybeSingle();

		if (existingTransaction) {
			fastify.log.info(
				`ℹ️ Achat Stripe ${stripePaymentIntentId} deja traite pour ${userId}`,
			);
			return;
		}

		const { data: profile, error: profileError } = await fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) {
			throw profileError ?? new Error("Profil introuvable");
		}

		const nextCredits = (profile.credits ?? 0) + creditsAmount;

		const { error: updateError } = await fastify.supabase
			.from("profiles")
			.update({ credits: nextCredits })
			.eq("id", userId);

		if (updateError) throw updateError;

		const { error: transactionError } = await fastify.supabase
			.from("credit_transactions")
			.insert({
				user_id: userId,
				amount: creditsAmount,
				reason: "stripe_purchase",
				stripe_payment_intent_id: stripePaymentIntentId,
			});

		if (transactionError) throw transactionError;

		fastify.log.info(
			`✅ ${creditsAmount} credits ajoutes pour ${userId} via ${stripePaymentIntentId}`,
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
				case "checkout.session.completed": {
					const session = event.data.object as Stripe.Checkout.Session;
					const checkoutType = session.metadata?.checkout_type;

					if (
						session.mode !== "payment" ||
						session.payment_status !== "paid" ||
						checkoutType !== "credit_pack"
					) {
						break;
					}

					const userId =
						session.metadata?.user_id ||
						(await getUserByCustomerId(session.customer ?? ""));
					const creditsAmount = Number(session.metadata?.credits_amount ?? 0);
					const paymentIntentId =
						typeof session.payment_intent === "string"
							? session.payment_intent
							: session.id;

					if (!userId || !Number.isFinite(creditsAmount) || creditsAmount <= 0) {
						fastify.log.warn(
							`⚠️ Session Stripe ${session.id} incomplete pour achat de credits`,
						);
						break;
					}

					await grantPurchasedCredits(userId, creditsAmount, paymentIntentId);
					break;
				}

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
