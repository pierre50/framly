import {
	FREE_PLAN,
	type Project,
	SUBSCRIPTION_PLANS,
	validateProjectFile,
} from "@framly/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { ProfileService } from "@/services/profile.service";
import type { ProjectService } from "@/services/project";

/**
 * Identifiants de l'utilisateur/session actuelle
 */
export interface RequestIdentifiers {
	userId: string | null;
	sessionId: string;
}

/**
 * Extrait les identifiants de la requête
 */
export function getIdentifiers(request: FastifyRequest): RequestIdentifiers {
	return {
		userId: request.user?.id || null,
		sessionId: request.sessionId,
	};
}

/**
 * Vérifie si un utilisateur/session possède un projet
 */
export function isProjectOwner(
	project: Project,
	identifiers: RequestIdentifiers,
): boolean {
	return (
		(!!identifiers.userId && project.userId === identifiers.userId) ||
		(project.sessionId === identifiers.sessionId && !project.userId)
	);
}

/**
 * Guard pour vérifier la propriété d'un projet dans les routes
 */
export async function guardProjectOwnership(
	request: FastifyRequest,
	reply: FastifyReply,
	projectService: ProjectService,
	projectId: string,
) {
	const identifiers = getIdentifiers(request);

	const project = await projectService.core.getById(projectId);

	if (!project) {
		throw reply.status(404).send({ error: "Projet non trouvé" });
	}

	if (!isProjectOwner(project, identifiers)) {
		throw reply.status(403).send({ error: "Accès non autorisé" });
	}

	return { project, ...identifiers };
}

/**
 * Guard pour les opérations sur les fichiers
 */
export async function guardFileOwnership(
	request: FastifyRequest,
	reply: FastifyReply,
	projectService: ProjectService,
	projectId: string,
	fileId: string,
) {
	const identifiers = getIdentifiers(request);

	const project = await projectService.core.getById(projectId);

	if (!project) {
		throw reply.status(404).send({ error: "Projet non trouvé" });
	}

	if (!isProjectOwner(project, identifiers)) {
		throw reply.status(403).send({ error: "Accès non autorisé" });
	}

	const file = await projectService.files.getFileById(projectId, fileId);

	if (!file) {
		throw reply.status(404).send({ error: "Fichier non trouvé" });
	}

	return { project, file, ...identifiers };
}

/**
 * Guard pour les routes protégées (authentifiées seulement)
 */
export function guardAuthenticated(
	request: FastifyRequest,
	reply: FastifyReply,
) {
	const userId = request.user?.id;

	if (!userId) {
		throw reply.status(401).send({ error: "Non authentifié" });
	}

	return { userId };
}

/**
 * Guard pour vérifier si l'utilisateur a atteint sa limite de projets
 */
export async function guardProjectLimit(
	request: FastifyRequest,
	reply: FastifyReply,
	projectService: ProjectService,
) {
	const identifiers = getIdentifiers(request);

	if (!identifiers.userId) {
		const sessionCount = await projectService.core.countBySession(
			identifiers.sessionId,
		);

		if (sessionCount >= 1) {
			throw reply.status(403).send({
				error: "Veuillez créer un compte pour continuer.",
				code: "AUTH_REQUIRED",
				limitReached: true,
			});
		}
	}

	return identifiers;
}

/**
 * Guard pour vérifier si l'utilisateur a atteint sa limite d'analyses sur un projet
 */
export async function guardAnalysisLimit(
	request: FastifyRequest,
	reply: FastifyReply,
	profileService: ProfileService,
) {
	const identifiers = getIdentifiers(request);

	if (!identifiers.userId) return identifiers;

	const profile = await profileService.getByUserId(identifiers.userId);

	if (profile?.planType === "pro") return identifiers;

	if ((profile?.analysesRemaining ?? 0) <= 0) {
		throw reply.status(403).send({
			error: "Vous avez atteint votre limite de 3 analyses.",
			code: "ANALYSIS_LIMIT_REACHED",
			limitReached: true,
		});
	}

	return identifiers;
}

export async function guardProjectFileQuota(
	request: FastifyRequest,
	reply: FastifyReply,
	projectService: ProjectService,
	profileService: ProfileService,
	projectId: string,
	fileInfo: { name: string; size: number; type: string },
	activeGroupId: string | null,
) {
	const identifiers = getIdentifiers(request);

	let plan = FREE_PLAN;
	if (identifiers.userId) {
		const profile = await profileService.getByUserId(identifiers.userId);
		if (profile?.planType === "pro") {
			plan = SUBSCRIPTION_PLANS.find((p) => p.id === "pro") || FREE_PLAN;
		}
	}

	const existingFiles =
		await projectService.files.getFilesByProjectId(projectId);

	const validation = validateProjectFile(fileInfo, existingFiles, {
		activeGroupId,
		planLimits: plan.limits,
		allowedMode: "all",
	});

	if (!validation.isValid) {
		throw reply.status(403).send({
			error: validation.error,
			code: "FILE_QUOTA_EXCEEDED",
		});
	}

	return { plan, existingFiles };
}
