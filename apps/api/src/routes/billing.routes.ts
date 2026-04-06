import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { BillingService } from "@/services/billing.service";

const checkoutSchema = z.object({
	priceId: z.string().min(1, "Price ID requis"),
	isSubscription: z.boolean(),
	creditsAmount: z.number().int().positive().optional(),
});

type CheckoutInput = z.infer<typeof checkoutSchema>;

function isStripeInvalidRequest(error: unknown): boolean {
	return (
		typeof error === "object" &&
		error !== null &&
		"type" in error &&
		(error as { type: string }).type === "StripeInvalidRequestError"
	);
}

export async function billingRoutes(fastify: FastifyInstance) {
	const billingService = new BillingService(fastify);

	/**
	 * GET /history
	 */
	fastify.get("/history", async (request, reply) => {
		try {
			const userId = request.user?.id;
			if (!userId)
				return reply.status(401).send({ message: "Non authentifié" });

			const profile = await billingService.getBillingProfile(userId);

			if (!profile.stripeCustomerId) {
				return reply.status(200).send({ success: true, data: [] });
			}

			const data = await billingService.getInvoiceHistory(
				profile.stripeCustomerId,
			);

			return reply.status(200).send({ success: true, data });
		} catch (error) {
			fastify.log.error(error);
			return reply.status(500).send({
				success: false,
				message: "Erreur lors de la récupération de l'historique",
			});
		}
	});

	/**
	 * POST /create-checkout
	 */
	fastify.post<{ Body: CheckoutInput }>(
		"/create-checkout",
		async (request, reply) => {
			const userId = request.user?.id;
			const userEmail = request.user?.email;

			if (!userId || !userEmail) {
				return reply
					.status(401)
					.send({ success: false, message: "Non authentifié" });
			}

			const validation = checkoutSchema.safeParse(request.body);
			if (!validation.success) {
				return reply.status(400).send({
					success: false,
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				const { priceId, isSubscription } = validation.data;

				const customerId = await billingService.getOrCreateCustomer(
					userId,
					userEmail,
				);

				const url = await billingService.createCheckoutSession(
					customerId,
					priceId,
					userId,
					isSubscription,
				);

				return reply.status(201).send({ success: true, data: { url } });
			} catch (error) {
				fastify.log.error(error);

				if (
					error &&
					typeof error === "object" &&
					"statusCode" in error &&
					(error as { statusCode?: unknown }).statusCode === 400
				) {
					return reply.status(400).send({
						success: false,
						message:
							error instanceof Error
								? error.message
								: "Paramètres de paiement invalides",
					});
				}

				if (isStripeInvalidRequest(error)) {
					return reply.status(400).send({
						success: false,
						message: "Paramètres Stripe invalides",
					});
				}

				return reply.status(500).send({
					success: false,
					message: "Erreur lors de la création de la session de paiement",
				});
			}
		},
	);

	/**
	 * POST /create-portal
	 */
	fastify.post("/create-portal", async (request, reply) => {
		try {
			const userId = request.user?.id;
			if (!userId) {
				return reply
					.status(401)
					.send({ success: false, message: "Non authentifié" });
			}

			const profile = await billingService.getBillingProfile(userId);

			if (!profile.stripeCustomerId) {
				return reply.status(400).send({
					success: false,
					message: "Aucun compte client Stripe configuré",
				});
			}

			const customerId = await billingService.getOrCreateCustomer(
				userId,
				request.user.email,
			);

			const url = await billingService.createPortalSession(customerId);

			return reply.status(201).send({ success: true, data: { url } });
		} catch (error) {
			fastify.log.error(error);

			if (
				error &&
				typeof error === "object" &&
				"statusCode" in error &&
				(error as { statusCode?: unknown }).statusCode === 400
			) {
				return reply.status(400).send({
					success: false,
					message:
						error instanceof Error
							? error.message
							: "Paramètres de paiement invalides",
				});
			}

			if (isStripeInvalidRequest(error)) {
				return reply.status(400).send({
					success: false,
					message: "Erreur Stripe: client invalide",
				});
			}

			return reply.status(500).send({
				success: false,
				message: "Erreur lors de la création du portail de facturation",
			});
		}
	});
}
