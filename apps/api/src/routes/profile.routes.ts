import { STORAGE_KEYS } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import {
	getAuthenticatedUser,
	type UpdatePasswordInput,
	type UpdateProfileInput,
	updatePasswordSchema,
	updateProfileSchema,
	validateSensitiveOperation,
} from "@/routes/guards/profile.guards";
import { AuthService } from "@/services/auth.service";
import { ProfileService } from "@/services/profile.service";
import { getErrorMessage, getErrorStatusCode } from "@/utils/utils";

export async function profileRoutes(fastify: FastifyInstance) {
	const profileService = new ProfileService(fastify);
	const authService = new AuthService(fastify);

	/**
	 * GET /me - Récupérer le profil de l'utilisateur authentifié
	 * ✅ Sécurisé: authentification requise
	 */
	fastify.get("/me", async (request, reply) => {
		try {
			const userId = getAuthenticatedUser(request);
			const profile = await profileService.getByUserId(userId);

			if (!profile) {
				return reply.status(404).send({ message: "Profil non trouvé" });
			}

			return { data: profile };
		} catch (error) {
			if (getErrorMessage(error) === "UNAUTHORIZED") {
				return reply.status(401).send({ message: "Non authentifié" });
			}
			fastify.log.error(error);
			return reply
				.status(500)
				.send({ message: "Erreur lors de la récupération" });
		}
	});

	/**
	 * PATCH /me - Mettre à jour le profil
	 * ✅ Sécurisé: authentification + validation Zod
	 */
	fastify.patch<{ Body: UpdateProfileInput }>("/me", async (request, reply) => {
		try {
			const userId = getAuthenticatedUser(request);

			const validation = updateProfileSchema.safeParse(request.body);

			if (!validation.success) {
				return reply.status(400).send({
					message: "Erreur de validation",
					errors: validation.error.flatten().fieldErrors,
				});
			}

			const profile = await profileService.update(userId, validation.data);

			return { data: profile, success: true };
		} catch (error) {
			if (getErrorMessage(error) === "UNAUTHORIZED") {
				return reply.status(401).send({ message: "Non authentifié" });
			}
			fastify.log.error(error);
			return reply
				.status(500)
				.send({ message: "Erreur lors de la mise à jour" });
		}
	});

	/**
	 * DELETE /me - Supprimer le compte complet
	 * ✅ Sécurisé:
	 *    - Authentification requise
	 *    - Token frais (moins de 5 minutes)
	 *    - Pas d'extraction du token du header (utiliser request.user)
	 *    - Rate limiting recommandé
	 */
	fastify.delete("/me", async (request, reply) => {
		try {
			const userId = getAuthenticatedUser(request);

			validateSensitiveOperation(request, reply);

			await authService.deleteUserFull(userId);

			reply.clearCookie(STORAGE_KEYS.SESSION_ID);

			return reply.status(204).send();
		} catch (error) {
			const statusCode = getErrorStatusCode(error);
			if (statusCode) {
				return reply
					.status(statusCode)
					.send({ message: getErrorMessage(error) });
			}
			if (getErrorMessage(error) === "UNAUTHORIZED") {
				return reply.status(401).send({ message: "Non authentifié" });
			}
			fastify.log.error(error);
			return reply.status(500).send({
				message: "Erreur lors de la suppression du compte",
			});
		}
	});

	/**
	 * PATCH /password - Changer le mot de passe
	 * ✅ Sécurisé:
	 *    - Authentification requise
	 *    - Token frais (moins de 5 minutes)
	 *    - Validation Zod stricte:
	 *      - Min 8 caractères
	 *      - Min 1 majuscule
	 *      - Min 1 minuscule
	 *      - Min 1 chiffre
	 *    - Confirmation de mot de passe
	 *    - Vérification ancien ≠ nouveau
	 *    - Rate limiting recommandé
	 */
	fastify.patch<{ Body: UpdatePasswordInput }>(
		"/password",
		async (request, reply) => {
			try {
				const userId = getAuthenticatedUser(request);

				validateSensitiveOperation(request, reply);

				const validation = updatePasswordSchema.safeParse(request.body);

				if (!validation.success) {
					return reply.status(400).send({
						message: "Erreur de validation",
						errors: validation.error.flatten().fieldErrors,
					});
				}

				const { currentPassword, newPassword } = validation.data;

				const result = await profileService.updatePassword(
					userId,
					currentPassword,
					newPassword,
				);

				if (!result.success) {
					return reply.status(401).send({
						message: "Mot de passe actuel incorrect",
					});
				}

				reply.clearCookie(STORAGE_KEYS.SESSION_ID);

				return {
					success: true,
					message: "Mot de passe mis à jour. Veuillez vous reconnecter.",
				};
			} catch (error) {
				if (getErrorStatusCode(error)) {
					return reply
						.status(getErrorStatusCode(error)!)
						.send({ message: getErrorMessage(error) });
				}
				if (getErrorMessage(error) === "UNAUTHORIZED") {
					return reply.status(401).send({ message: "Non authentifié" });
				}

				fastify.log.error(error);

				return reply.status(500).send({
					message: "Erreur lors de la mise à jour du mot de passe",
				});
			}
		},
	);

	fastify.get("/me/stats", async (request, reply) => {
		try {
			const userId = getAuthenticatedUser(request);

			const stats = await profileService.getStats(userId);
			return { data: { stats } };
		} catch (error) {
			if (getErrorMessage(error) === "UNAUTHORIZED") {
				return reply.status(401).send({ message: "Non authentifié" });
			}
			fastify.log.error(error);
			return reply
				.status(500)
				.send({ message: "Erreur lors de la récupération" });
		}
	});
}
