import type { AppLanguage } from "./web.js";

export const API_ERROR_CODES = {
	validationError: "VALIDATION_ERROR",
	serverError: "SERVER_ERROR",
	insufficientCredits: "INSUFFICIENT_CREDITS",
	videoNotFound: "VIDEO_NOT_FOUND",
	sceneNotFound: "SCENE_NOT_FOUND",
	publicationNotFound: "PUBLICATION_NOT_FOUND",
	invalidStatus: "INVALID_STATUS",
	scenesLockedDuringGeneration: "SCENES_LOCKED_DURING_GENERATION",
	imagesNotReady: "IMAGES_NOT_READY",
	imageRequiredForVideo: "IMAGE_REQUIRED_FOR_VIDEO",
	noSceneAvailableForAssembly: "NO_SCENE_AVAILABLE_FOR_ASSEMBLY",
	narrationDisabledForVideo: "NARRATION_DISABLED_FOR_VIDEO",
	noValidSceneToGenerate: "NO_VALID_SCENE_TO_GENERATE",
	duplicatePublication: "DUPLICATE_PUBLICATION",
	ambienceNotFound: "AMBIENCE_NOT_FOUND",
	profileNotFound: "PROFILE_NOT_FOUND",
} as const;

export type ApiErrorCode =
	(typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

type ApiErrorCopy = Record<ApiErrorCode, string>;

const fr: ApiErrorCopy = {
	VALIDATION_ERROR: "Erreur de validation",
	SERVER_ERROR: "Erreur serveur",
	INSUFFICIENT_CREDITS: "Crédits insuffisants",
	VIDEO_NOT_FOUND: "Vidéo introuvable",
	SCENE_NOT_FOUND: "Scène introuvable",
	PUBLICATION_NOT_FOUND: "Publication introuvable",
	INVALID_STATUS: "Statut invalide",
	SCENES_LOCKED_DURING_GENERATION:
		"Impossible de modifier les scènes pendant une génération en cours",
	IMAGES_NOT_READY: "Les images ne sont pas encore prêtes",
	IMAGE_REQUIRED_FOR_VIDEO: "Image requise pour générer la vidéo",
	NO_SCENE_AVAILABLE_FOR_ASSEMBLY: "Aucune scène disponible pour l'assemblage",
	NARRATION_DISABLED_FOR_VIDEO: "La narration est désactivée pour cette vidéo",
	NO_VALID_SCENE_TO_GENERATE: "Aucune scène valide à générer",
	DUPLICATE_PUBLICATION: "Cette publication existe déjà pour ce projet",
	AMBIENCE_NOT_FOUND: "Ambiance introuvable",
	PROFILE_NOT_FOUND: "Profil introuvable",
};

const en: ApiErrorCopy = {
	VALIDATION_ERROR: "Validation error",
	SERVER_ERROR: "Server error",
	INSUFFICIENT_CREDITS: "Not enough credits",
	VIDEO_NOT_FOUND: "Project not found",
	SCENE_NOT_FOUND: "Scene not found",
	PUBLICATION_NOT_FOUND: "Publication not found",
	INVALID_STATUS: "Invalid status",
	SCENES_LOCKED_DURING_GENERATION:
		"Scenes cannot be edited while generation is in progress",
	IMAGES_NOT_READY: "Images are not ready yet",
	IMAGE_REQUIRED_FOR_VIDEO: "An image is required before generating the video",
	NO_SCENE_AVAILABLE_FOR_ASSEMBLY: "No scene is available for assembly",
	NARRATION_DISABLED_FOR_VIDEO: "Narration is disabled for this video",
	NO_VALID_SCENE_TO_GENERATE: "No valid scene to generate",
	DUPLICATE_PUBLICATION: "This publication already exists for this project",
	AMBIENCE_NOT_FOUND: "Track not found",
	PROFILE_NOT_FOUND: "Profile not found",
};

const copies: Record<AppLanguage, ApiErrorCopy> = { fr, en };

export function getApiErrorCopy(language: AppLanguage): ApiErrorCopy {
	return copies[language] ?? copies.fr;
}

export function getApiErrorMessage(
	language: AppLanguage,
	code: ApiErrorCode,
): string {
	return getApiErrorCopy(language)[code];
}
