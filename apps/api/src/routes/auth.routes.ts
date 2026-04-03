import {
	PASSWORD_MIN_LENGTH,
	PASSWORD_REGEX,
	VALIDATION_MESSAGES,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AuthService } from "@/services/auth.service";
import { getErrorMessage, getErrorStatusCode } from "@/utils/utils";

const signUpSchema = z.object({
	email: z
		.string()
		.email(VALIDATION_MESSAGES.email.invalid)
		.refine((e) => !e.includes("+"), VALIDATION_MESSAGES.email.alias),
	password: z
		.string()
		.min(PASSWORD_MIN_LENGTH, VALIDATION_MESSAGES.password.minLength)
		.regex(PASSWORD_REGEX, VALIDATION_MESSAGES.password.uppercase),
	firstName: z.string().min(1, VALIDATION_MESSAGES.firstName.required),
	lastName: z.string().min(1, VALIDATION_MESSAGES.lastName.required),
	region: z.string().min(1, VALIDATION_MESSAGES.region.required),
	zipCode: z.string().min(1, VALIDATION_MESSAGES.zipCode.required),
});

const signInSchema = z.object({
	email: z.string().email("Email invalide"),
	password: z.string().min(1, "Mot de passe requis"),
});

const resetPasswordSchema = z.object({
	password: z
		.string()
		.min(8, "Min 8 caractères")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
			"Min 1 majuscule, 1 minuscule, 1 chiffre",
		),
});

const forgotPasswordSchema = z.object({
	email: z.string().email("Email invalide"),
});

export async function authRoutes(fastify: FastifyInstance) {
	const authService = new AuthService(fastify);

	/**
	 * POST /signup - Créer un compte
	 * ✅ Validation Zod
	 * ✅ Email de confirmation
	 */
	fastify.post<{ Body: z.infer<typeof signUpSchema> }>(
		"/signup",
		async (request, reply) => {
			const validation = signUpSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				const data = await authService.signUp(validation.data);
				return reply.status(200).send({ data, success: true });
			} catch (error) {
				fastify.log.error(error);
				return reply.status(getErrorStatusCode(error) || 400).send({
					message: getErrorMessage(error) || "Erreur lors de l'inscription",
				});
			}
		},
	);

	/**
	 * POST /signin - Se connecter
	 * ✅ Validation Zod
	 * ✅ Rate limiting recommandé
	 */
	fastify.post<{ Body: z.infer<typeof signInSchema> }>(
		"/signin",
		async (request, reply) => {
			const validation = signInSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				const data = await authService.signIn(validation.data);

				return reply.status(200).send({
					data,
					success: true,
				});
			} catch (error) {
				fastify.log.error(error);

				return reply.status(401).send({
					message: "Identifiants invalides",
				});
			}
		},
	);

	/**
	 * POST /forgot-password - Demander une réinitialisation
	 * ✅ Validation Zod
	 * ✅ Rate limiting recommandé
	 */
	fastify.post<{ Body: z.infer<typeof forgotPasswordSchema> }>(
		"/forgot-password",
		async (request, reply) => {
			const validation = forgotPasswordSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				const origin = request.headers.origin || fastify.config.FRONTEND_URL;

				await authService.sendResetPasswordEmail(validation.data.email, origin);

				return reply.status(200).send({
					success: true,
					message:
						"Si cet email existe, un lien de réinitialisation a été envoyé",
				});
			} catch (error) {
				fastify.log.error(error);

				return reply.status(500).send({
					message: "Erreur lors de l'envoi du lien",
				});
			}
		},
	);

	/**
	 * POST /reset-password - Réinitialiser le mot de passe
	 * ✅ Validation Zod
	 * ✅ Vérification du token
	 * ✅ Rate limiting recommandé
	 */
	fastify.post<{ Body: z.infer<typeof resetPasswordSchema> }>(
		"/reset-password",
		async (request, reply) => {
			const validation = resetPasswordSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			const authHeader = request.headers.authorization;
			const token = authHeader?.split(" ")[1];

			if (!token) {
				return reply.status(401).send({
					message: "Token manquant ou invalide",
				});
			}

			try {
				await authService.resetPasswordWithToken(
					token,
					validation.data.password,
				);

				return reply.status(200).send({
					success: true,
					message: "Mot de passe mis à jour avec succès",
				});
			} catch (error) {
				fastify.log.error(error);

				const msg = getErrorMessage(error);

				if (msg.includes("expired")) {
					return reply.status(401).send({
						message: "Le lien a expiré, demandez une nouvelle réinitialisation",
					});
				}

				if (msg.includes("invalid")) {
					return reply.status(401).send({
						message: "Token invalide",
					});
				}

				return reply.status(400).send({
					message: "Erreur lors de la mise à jour du mot de passe",
				});
			}
		},
	);

	/**
	 * POST /resend-verification-email - Renvoyer un lien de vérification
	 * ✅ Pour les utilisateurs qui n'ont pas encore vérifié leur email
	 */
	fastify.post<{ Body: z.infer<typeof forgotPasswordSchema> }>(
		"/resend-verification-email",
		async (request, reply) => {
			const validation = forgotPasswordSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			try {
				const origin = request.headers.origin || fastify.config.FRONTEND_URL;

				await authService.sendVerificationEmail(validation.data.email, origin);

				return reply.status(200).send({
					success: true,
					message: "Lien de vérification envoyé",
				});
			} catch (error) {
				fastify.log.error(error);
				return reply.status(500).send({
					message: "Erreur lors de l'envoi du lien",
				});
			}
		},
	);

	/**
	 * GET /auth/google - Initier la connexion Google
	 */
	fastify.get("/google", async (request, reply) => {
		const origin = request.headers.origin || fastify.config.FRONTEND_URL;

		const rootUrl = "https://accounts.google.com/o/oauth2/v2/auth";
		const options = {
			redirect_uri: `${origin}/auth/session`,
			client_id: fastify.config.GOOGLE_CLIENT_ID,
			access_type: "offline",
			response_type: "code",
			prompt: "select_account",
			scope: [
				"https://www.googleapis.com/auth/userinfo.profile",
				"https://www.googleapis.com/auth/userinfo.email",
			].join(" "),
		};

		const qs = new URLSearchParams(options);
		return reply.redirect(`${rootUrl}?${qs.toString()}`);
	});

	/**
	 * POST /google/callback - Échanger le code contre une session Framly
	 */
	fastify.post<{ Body: { code: string } }>(
		"/google/callback",
		async (request, reply) => {
			const { code } = request.body;

			try {
				const data = await authService.signInWithGoogle(code);
				return reply.status(200).send({ data, success: true });
			} catch (error) {
				fastify.log.error(error);
				return reply.status(400).send({ message: getErrorMessage(error) });
			}
		},
	);
}
