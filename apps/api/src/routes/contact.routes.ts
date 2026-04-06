import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MailService } from "@/services/mail.service";

/**
 * Schéma de validation pour le contact
 */
const contactSchema = z.object({
	name: z
		.string()
		.min(2, "Le nom doit contenir au moins 2 caractères")
		.max(100, "Le nom est trop long"),
	email: z.string().email("Email invalide"),
	subject: z
		.string()
		.min(5, "Le sujet doit contenir au moins 5 caractères")
		.max(200, "Le sujet est trop long"),
	message: z
		.string()
		.min(10, "Le message doit contenir au moins 10 caractères")
		.max(5000, "Le message est trop long"),
});

type ContactInput = z.infer<typeof contactSchema>;

export async function contactRoutes(fastify: FastifyInstance) {
	const mailService = new MailService(fastify);

	/**
	 * POST /contact - Envoyer un message de contact
	 * ✅ Validation Zod
	 * ✅ Rate limiting recommandé (1 par IP par 5 min)
	 */
	fastify.post<{ Body: ContactInput }>(
		"/contact",
		{
			config: {
				rateLimit: {
					max: 3,
					timeWindow: "15 minutes",
				},
			},
		},
		async (request, reply) => {
			const validation = contactSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					success: false,
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				await mailService.sendContactEmail(validation.data);

				return reply.status(200).send({
					success: true,
					data: { message: "Message envoyé avec succès." },
				});
			} catch (error) {
				fastify.log.error(error);

				return reply.status(500).send({
					success: false,
					message: "Erreur lors de l'envoi du message. Veuillez réessayer.",
				});
			}
		},
	);
}
