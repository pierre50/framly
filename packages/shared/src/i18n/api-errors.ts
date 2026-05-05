import type { AppLanguage } from "./web.js";

export const API_ERROR_CODES = {
	validationError: "VALIDATION_ERROR",
	serverError: "SERVER_ERROR",
	sensitivePrompt: "SENSITIVE_PROMPT",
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
	profileAudioTrackNotFound: "PROFILE_AUDIO_TRACK_NOT_FOUND",
	projectCharacterNotFound: "PROJECT_CHARACTER_NOT_FOUND",
	projectCharacterReferenceImageNotFound:
		"PROJECT_CHARACTER_REFERENCE_IMAGE_NOT_FOUND",
	projectCharacterReferenceLimitReached:
		"PROJECT_CHARACTER_REFERENCE_LIMIT_REACHED",
	profileNotFound: "PROFILE_NOT_FOUND",
	decomposeFailed: "DECOMPOSE_FAILED",
	invalidVideoBrief: "INVALID_VIDEO_BRIEF",
	uploadMissingFile: "UPLOAD_MISSING_FILE",
	uploadInvalidFileType: "UPLOAD_INVALID_FILE_TYPE",
} as const;

export type ApiErrorCode =
	(typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

type ApiErrorCopy = Record<ApiErrorCode, string>;

const fr: ApiErrorCopy = {
	VALIDATION_ERROR: "Erreur de validation",
	SERVER_ERROR: "Erreur serveur",
	SENSITIVE_PROMPT:
		"Ce brief contient du contenu sensible que Framly ne peut pas générer.",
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
	PROFILE_AUDIO_TRACK_NOT_FOUND: "Musique introuvable",
	PROJECT_CHARACTER_NOT_FOUND: "Personnage introuvable",
	PROJECT_CHARACTER_REFERENCE_IMAGE_NOT_FOUND: "Image de référence introuvable",
	PROJECT_CHARACTER_REFERENCE_LIMIT_REACHED:
		"Ce personnage a déjà le nombre maximum d'images de référence",
	PROFILE_NOT_FOUND: "Profil introuvable",
	DECOMPOSE_FAILED:
		"Impossible de transformer ce storyboard en scènes assez claires. Essaie de préciser un peu plus les scènes ou relance une génération.",
	INVALID_VIDEO_BRIEF:
		"Ton brief ne décrit pas encore un vrai scénario vidéo. Ajoute un sujet visible, une action ou une transformation à générer.",
	UPLOAD_MISSING_FILE: "Aucun fichier n'a été envoyé.",
	UPLOAD_INVALID_FILE_TYPE:
		"Le type de fichier envoyé n'est pas pris en charge.",
};

const en: ApiErrorCopy = {
	VALIDATION_ERROR: "Validation error",
	SERVER_ERROR: "Server error",
	SENSITIVE_PROMPT:
		"This brief contains sensitive content that Framly cannot generate.",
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
	PROFILE_AUDIO_TRACK_NOT_FOUND: "Track not found",
	PROJECT_CHARACTER_NOT_FOUND: "Character not found",
	PROJECT_CHARACTER_REFERENCE_IMAGE_NOT_FOUND: "Reference image not found",
	PROJECT_CHARACTER_REFERENCE_LIMIT_REACHED:
		"This character already has the maximum number of reference images",
	PROFILE_NOT_FOUND: "Profile not found",
	DECOMPOSE_FAILED:
		"Unable to turn this storyboard into clear enough scenes. Try making the scenes a bit more specific or run the generation again.",
	INVALID_VIDEO_BRIEF:
		"Your brief does not describe a real video scenario yet. Add a visible subject, an action, or a transformation to generate.",
	UPLOAD_MISSING_FILE: "No file was uploaded.",
	UPLOAD_INVALID_FILE_TYPE: "This file type is not supported.",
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
