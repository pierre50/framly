import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

/**
 * Valider et extraire l'utilisateur authentifié
 * Centralisé et réutilisable
 */
export function getAuthenticatedUser(request: FastifyRequest) {
	const userId = request.user?.id;

	if (!userId) {
		throw new Error("UNAUTHORIZED");
	}

	return userId;
}

/**
 * Schéma de validation pour PATCH /me
 */
export const updateProfileSchema = z.object({
	firstName: z
		.string()
		.min(1, "Le prénom est requis")
		.max(50, "Le prénom est trop long")
		.optional(),
	lastName: z
		.string()
		.min(1, "Le nom est requis")
		.max(50, "Le nom est trop long")
		.optional(),
	zipCode: z
		.string()
		.regex(/^\d{5}$/, "Code postal invalide (5 chiffres)")
		.optional(),
	region: z
		.string()
		.min(1, "La région est requise")
		.max(100, "La région est trop long")
		.optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Schéma de validation pour PATCH /password
 */
export const updatePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Le mot de passe actuel est requis"),
		newPassword: z
			.string()
			.min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères")
			.max(128, "Le mot de passe est trop long")
			.regex(
				/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
				"Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre",
			),
		confirmPassword: z.string(),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Les mots de passe ne correspondent pas",
		path: ["confirmPassword"],
	})
	.refine((data) => data.currentPassword !== data.newPassword, {
		message: "Le nouveau mot de passe doit être différent de l'ancien",
		path: ["newPassword"],
	});

export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;

/**
 * Middleware pour valider le body avec Zod
 */
export function createValidationMiddleware<T>(schema: z.ZodSchema) {
	return (body: unknown): T => {
		const validation = schema.safeParse(body);

		if (!validation.success) {
			const errors = validation.error.flatten().fieldErrors;
			throw Object.assign(new Error("Validation failed"), {
				statusCode: 400,
				validation: errors,
			});
		}

		return validation.data as T;
	};
}

/**
 * Guard pour les opérations sensibles (suppression, changement de mot de passe)
 */
export function validateSensitiveOperation(
	request: FastifyRequest,
	reply: FastifyReply,
) {
	const userId = getAuthenticatedUser(request);

	const tokenIssuedAt = request.user.iat;

	if (tokenIssuedAt) {
		const ageInSeconds = Math.floor(Date.now() / 1000) - tokenIssuedAt;
		const maxAgeSeconds = 5 * 60;

		if (ageInSeconds > maxAgeSeconds) {
			throw reply.status(401).send({
				message:
					"Session expirée pour les opérations sensibles. Veuillez vous reconnecter.",
			});
		}
	}

	return userId;
}

interface ValidationErrorShape {
	message?: string;
	validation?: Record<string, string[]>;
}

/**
 * Helper pour gérer les erreurs de validation
 */
export function formatValidationError(error: ValidationErrorShape) {
	if (error.validation) {
		return {
			message: "Erreur de validation",
			errors: error.validation,
		};
	}

	return {
		message: error.message || "Erreur lors du traitement",
	};
}
