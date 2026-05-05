import type {
	ApiErrorCode,
	AppLanguage,
	CreateProjectDraftBody,
	CreateProjectBody,
	CreateProjectPublicationBody,
	DecomposedScene,
	DecomposeProjectBody,
	GenerateStoryboardBody,
	UpdateProjectArchiveBody,
	UpdateProjectFavoriteBody,
	UpdateProjectLastVisitedStepBody,
	UpdateProjectMetaBody,
	UpdateProjectPublicationBody,
	UpdateProjectSetupBody,
	UpdateStoryboardProjectBody,
} from "@framly/shared";
import {
	AMBIENCE_TRACKS,
	API_ERROR_CODES,
	containsSensitivePromptContent,
	getApiErrorMessage,
	SCENE_COUNT_OPTIONS,
	SCENE_DURATION_OPTIONS,
	type SceneDurationOption,
	TARGET_DURATION_OPTIONS,
} from "@framly/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { guardProjectAuthenticated } from "@/routes/guards/project.guards";
import { ProjectService } from "@/services/project/project.service";
import { ApiRouteError, isApiRouteError } from "@/utils/apiErrors";
import { getErrorMessage } from "@/utils/utils";

const projectIdParamSchema = z.object({
	id: z.string().uuid("Identifiant de projet invalide"),
});

const publicationParamsSchema = z.object({
	id: z.string().uuid("Identifiant de projet invalide"),
	publicationId: z.string().uuid("Identifiant de publication invalide"),
});

const sceneIndexParamsSchema = z.object({
	id: z.string().uuid("Identifiant de projet invalide"),
	index: z.coerce.number().int().min(0, "Index de scene invalide"),
});
const sceneDownloadQuerySchema = z.object({
	asset: z.enum(["image", "video", "audio"]),
});
const imageUploadMimeSchema = z.enum(["image/jpeg", "image/png", "image/webp"]);
const videoUploadMimeSchema = z.enum([
	"video/mp4",
	"video/quicktime",
	"video/webm",
]);
const PROJECT_CHARACTER_REFERENCE_MAX_SIZE_BYTES = 8 * 1024 * 1024;

const sceneDurationSchema = z.custom<SceneDurationOption>(
	(value) =>
		typeof value === "number" &&
		SCENE_DURATION_OPTIONS.includes(value as SceneDurationOption),
	"Durée de scène invalide",
);
const VIDEO_PROMPT_MIN_LENGTH = 25;
const VIDEO_PROMPT_MAX_LENGTH = 5000;
const sceneCountSchema = z.custom<(typeof SCENE_COUNT_OPTIONS)[number]>(
	(value) =>
		typeof value === "number" &&
		SCENE_COUNT_OPTIONS.includes(value as (typeof SCENE_COUNT_OPTIONS)[number]),
	"Nombre de scènes invalide",
);
const targetDurationSchema = z.custom<(typeof TARGET_DURATION_OPTIONS)[number]>(
	(value) =>
		typeof value === "number" &&
		TARGET_DURATION_OPTIONS.includes(
			value as (typeof TARGET_DURATION_OPTIONS)[number],
		),
	"Durée cible invalide",
);
const templateSchema = z.enum(["educatif", "cinema", "anime"]);
const languageSchema = z.enum(["fr", "en"]);
const finalVideoDownloadQuerySchema = z.object({
	language: languageSchema.optional(),
	versionId: z.string().uuid("Identifiant de version invalide").optional(),
});
const outputLanguagesSchema = z
	.array(languageSchema)
	.min(1)
	.max(2)
	.transform((languages) => Array.from(new Set(languages)));
const characterSchema = z.enum([
	"none",
	"everyman",
	"skeleton",
	"napoleon",
	"samurai",
	"scientist",
	"astronaut",
	"knight",
]);
const toneSchema = z.enum(["humor", "serious", "dramatic"]);
const visualStyleSchema = z.enum([
	"none",
	"historical",
	"science",
	"documentary",
	"construction",
	"before_after",
	"restoration",
	"makeover",
	"what_if",
	"mashup",
	"absurd",
	"body",
	"mental",
	"pov",
	"dreamcore",
	"liminal",
	"weirdcore",
	"analog_horror",
	"archive_vhs",
	"ps2",
	"disposable_film",
	"street_interview",
	"editorial",
	"readable",
	"cinematic",
	"dream",
	"surreal",
]);

const audioModeSchema = z.enum(["narration", "none"]);
const voiceGenderSchema = z.enum(["female", "male"]);
const customAmbienceTrackIdSchema = z
	.string()
	.uuid("Identifiant de musique invalide");
const ambienceTrackIds = AMBIENCE_TRACKS.map((track) => track.id) as [
	string,
	...string[],
];
const ambienceTrackIdSchema = z.enum(ambienceTrackIds);
const imageProviderSchema = z.enum(["fal", "openai", "grok"]);
const characterProfileIdSchema = z
	.string()
	.trim()
	.transform((id) =>
		id
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.replace(/[^a-z0-9-]/g, "-")
			.replace(/-+/g, "-")
			.replace(/^-|-$/g, ""),
	)
	.pipe(
		z
			.string()
			.min(1, "Identifiant personnage invalide")
			.max(80, "Identifiant personnage invalide")
			.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, "Identifiant personnage invalide"),
	);
const projectCharacterParamsSchema = z.object({
	id: z.string().uuid("Identifiant de projet invalide"),
	characterId: characterProfileIdSchema,
});
const projectCharacterReferenceImageParamsSchema = z.object({
	id: z.string().uuid("Identifiant de projet invalide"),
	characterId: characterProfileIdSchema,
	referenceImageId: z
		.string()
		.uuid("Identifiant d'image de référence invalide"),
});

const UUID_RE =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCENE_ID_RE =
	/^scene-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-\d{1,2}$/i;
const sceneIdSchema = z
	.string()
	.refine(
		(v) => UUID_RE.test(v) || SCENE_ID_RE.test(v),
		"Identifiant de scene invalide",
	);

const sceneSchema = z.object({
	id: sceneIdSchema,
	order: z.number().int().min(0).max(20),
	storyboardSceneId: z
		.string()
		.uuid("Identifiant storyboard invalide")
		.nullable()
		.optional(),
	characterIds: z.array(characterProfileIdSchema).max(8).optional(),
	narration: z.string().trim().max(5000),
	sceneKeyword: z.string().trim().max(500).nullable().optional(),
	visualSubject: z.string().trim().max(500).nullable().optional(),
	discoveryPoint: z.string().trim().max(500).nullable().optional(),
	motionBeat: z.string().trim().max(500).nullable().optional(),
	locationAnchor: z.string().trim().max(500).nullable().optional(),
	transitionType: z
		.enum([
			"enter",
			"approach",
			"observe",
			"discover",
			"escalate",
			"reveal",
			"payoff",
		])
		.nullable()
		.optional(),
	sceneSignals: z
		.record(z.string().trim().max(64), z.string().trim().max(500).nullable())
		.nullable()
		.optional(),
	imagePrompt: z.string().trim().max(5000),
	videoPrompt: z.string().trim().max(5000),
	duration: sceneDurationSchema,
	audioUrl: z.string().url().nullable().optional(),
	audioDurationSeconds: z.number().positive().max(300).nullable().optional(),
	narrationFitStatus: z
		.enum(["ok", "too_short", "too_long"])
		.nullable()
		.optional(),
	narrationFitAttempts: z.number().int().min(0).max(10).nullable().optional(),
	imageSource: z.enum(["generated", "uploaded"]).nullable().optional(),
	videoSource: z.enum(["generated", "uploaded"]).nullable().optional(),
	audioStale: z.boolean().optional(),
	imageStale: z.boolean().optional(),
	videoStale: z.boolean().optional(),
});

function requireNarrationWhenEnabled<
	T extends {
		audioMode?: z.infer<typeof audioModeSchema>;
		scenes: z.infer<typeof sceneSchema>[];
	},
>(body: T, ctx: z.RefinementCtx) {
	if ((body.audioMode ?? "narration") === "none") return;

	for (const [index, scene] of body.scenes.entries()) {
		if (scene.narration.trim().length > 0) continue;
		ctx.addIssue({
			code: z.ZodIssueCode.custom,
			message: "La narration est requise",
			path: ["scenes", index, "narration"],
		});
	}
}

function requireSafePrompt<
	T extends {
		prompt: string;
		sceneBriefs?: { brief: string }[];
	},
>(body: T, ctx: z.RefinementCtx) {
	const sceneBriefs = body.sceneBriefs?.map((scene) => scene.brief) ?? [];
	if (!containsSensitivePromptContent([body.prompt, ...sceneBriefs])) {
		return;
	}

	ctx.addIssue({
		code: z.ZodIssueCode.custom,
		message: API_ERROR_CODES.sensitivePrompt,
		path: ["prompt"],
	});
}

function forbidMultipleAmbienceSources<
	T extends {
		ambienceTrackId?: string | null;
		customAmbienceTrackId?: string | null;
	},
>(body: T, ctx: z.RefinementCtx) {
	if (!body.ambienceTrackId || !body.customAmbienceTrackId) return;

	ctx.addIssue({
		code: z.ZodIssueCode.custom,
		message: "Choisis soit une ambiance Framly, soit une musique perso.",
		path: ["customAmbienceTrackId"],
	});
}

const previewAudioBodySchema = z.object({
	scenes: z
		.array(
			z.object({
				id: sceneIdSchema,
				narration: z
					.string()
					.trim()
					.min(1, "La narration est requise")
					.max(5000),
				duration: sceneDurationSchema,
			}),
		)
		.min(1, "Les scenes sont requises")
		.max(7, "Trop de scenes"),
});

const socialHashtagsSchema = z
	.array(
		z
			.string()
			.trim()
			.min(1)
			.max(40)
			.regex(/^#?[A-Za-z0-9_]+$/),
	)
	.max(12);

const decomposeBodySchema = z
	.object({
		projectId: z.string().uuid().optional(),
		prompt: z
			.string()
			.trim()
			.min(
				VIDEO_PROMPT_MIN_LENGTH,
				`Le prompt doit contenir au moins ${VIDEO_PROMPT_MIN_LENGTH} caractères`,
			)
			.max(VIDEO_PROMPT_MAX_LENGTH),
		template: templateSchema,
		sceneCount: sceneCountSchema.optional(),
		targetDurationSeconds: targetDurationSchema.optional(),
		sceneBriefs: z
			.array(
				z.object({
					id: z.string().uuid().optional(),
					order: z.number().int().min(1).max(10),
					duration: sceneDurationSchema,
					brief: z.string().trim().min(1).max(1500),
					characterIds: z.array(characterProfileIdSchema).max(8).optional(),
					narrativeRole: z.string().trim().min(1).max(80).optional(),
					userBeat: z.string().trim().min(1).max(500).optional(),
					visualBeat: z.string().trim().min(1).max(500).optional(),
					reveal: z.string().trim().min(1).max(500).optional(),
					mustPreserve: z
						.array(z.string().trim().min(1).max(200))
						.max(8)
						.optional(),
					forbidden: z
						.array(z.string().trim().min(1).max(200))
						.max(8)
						.optional(),
				}),
			)
			.min(1)
			.max(10)
			.optional(),
		language: languageSchema,
		outputLanguages: outputLanguagesSchema.optional(),
		character: characterSchema,
		tone: toneSchema,
		visualStyle: visualStyleSchema.optional(),
		audioMode: audioModeSchema.optional(),
		voiceGender: voiceGenderSchema.optional(),
		keepSourceAudioWhenAvailable: z.boolean().optional(),
		subtitleEnabled: z.boolean().optional(),
		ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
		customAmbienceTrackId: customAmbienceTrackIdSchema.nullable().optional(),
	})
	.superRefine(requireSafePrompt)
	.superRefine(forbidMultipleAmbienceSources);

const storyboardSceneBriefSchema = z.object({
	id: sceneIdSchema.optional(),
	order: z.number().int().min(1).max(10),
	duration: sceneDurationSchema,
	brief: z
		.string()
		.trim()
		.min(1, "La description de scene est requise")
		.max(1500),
	characterIds: z.array(characterProfileIdSchema).max(8).optional(),
	narrativeRole: z.string().trim().min(1).max(80).optional(),
	userBeat: z.string().trim().min(1).max(500).optional(),
	visualBeat: z.string().trim().min(1).max(500).optional(),
	reveal: z.string().trim().min(1).max(500).optional(),
	mustPreserve: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
	forbidden: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
});

const createProjectBodySchema = z
	.object({
		prompt: z
			.string()
			.trim()
			.min(
				VIDEO_PROMPT_MIN_LENGTH,
				`Le prompt doit contenir au moins ${VIDEO_PROMPT_MIN_LENGTH} caractères`,
			)
			.max(VIDEO_PROMPT_MAX_LENGTH),
		template: templateSchema,
		language: languageSchema,
		outputLanguages: outputLanguagesSchema.optional(),
		character: characterSchema,
		scenes: z.array(sceneSchema).min(1, "Les scenes sont requises").max(10),
		tone: toneSchema,
		visualStyle: visualStyleSchema.optional(),
		audioMode: audioModeSchema.optional(),
		voiceGender: voiceGenderSchema.optional(),
		keepSourceAudioWhenAvailable: z.boolean().optional(),
		targetDurationSeconds: targetDurationSchema.optional(),
		subtitleEnabled: z.boolean().optional(),
		ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
		customAmbienceTrackId: customAmbienceTrackIdSchema.nullable().optional(),
		socialHashtags: socialHashtagsSchema.optional(),
		decomposeTraceGroupId: z.string().uuid().optional(),
	})
	.superRefine(requireNarrationWhenEnabled)
	.superRefine(forbidMultipleAmbienceSources);

const createProjectDraftBodySchema = z
	.object({
		prompt: z
			.string()
			.trim()
			.min(
				VIDEO_PROMPT_MIN_LENGTH,
				`Le prompt doit contenir au moins ${VIDEO_PROMPT_MIN_LENGTH} caractères`,
			)
			.max(VIDEO_PROMPT_MAX_LENGTH),
		language: languageSchema,
		visualStyle: visualStyleSchema.optional(),
		targetDurationSeconds: targetDurationSchema.optional(),
	})
	.superRefine(requireSafePrompt);

const generateStoryboardBodySchema = z
	.object({
		prompt: z
			.string()
			.trim()
			.min(
				VIDEO_PROMPT_MIN_LENGTH,
				`Le prompt doit contenir au moins ${VIDEO_PROMPT_MIN_LENGTH} caractères`,
			)
			.max(VIDEO_PROMPT_MAX_LENGTH),
		template: templateSchema,
		sceneCount: sceneCountSchema.optional(),
		targetDurationSeconds: targetDurationSchema.optional(),
		language: languageSchema,
		outputLanguages: outputLanguagesSchema.optional(),
		character: characterSchema,
		tone: toneSchema,
		visualStyle: visualStyleSchema.optional(),
		audioMode: audioModeSchema.optional(),
		voiceGender: voiceGenderSchema.optional(),
		keepSourceAudioWhenAvailable: z.boolean().optional(),
		subtitleEnabled: z.boolean().optional(),
		ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
		customAmbienceTrackId: customAmbienceTrackIdSchema.nullable().optional(),
	})
	.superRefine(requireSafePrompt)
	.superRefine(forbidMultipleAmbienceSources);

const updateStoryboardProjectBodySchema = z.object({
	storyboardScenes: z.array(storyboardSceneBriefSchema).min(1).max(10),
});

const updateScenesBodySchema = z.object({
	scenes: z.array(sceneSchema).min(1, "Les scenes sont requises").max(10),
});

const updateLastVisitedStepBodySchema = z.object({
	lastVisitedStep: z.union([
		z.literal(1),
		z.literal(2),
		z.literal(3),
		z.literal(4),
	]),
});

const updateFavoriteBodySchema = z.object({
	isFavorite: z.boolean(),
});

const updateProjectMetaBodySchema = z.object({
	title: z.string().trim().min(1, "Le nom du projet est requis").max(80),
});

const updateProjectSetupBodySchema = z
	.object({
		template: templateSchema.optional(),
		outputLanguages: outputLanguagesSchema.optional(),
		audioMode: audioModeSchema.optional(),
		voiceGender: voiceGenderSchema.optional(),
		keepSourceAudioWhenAvailable: z.boolean().optional(),
		subtitleEnabled: z.boolean().optional(),
		ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
		customAmbienceTrackId: customAmbienceTrackIdSchema.nullable().optional(),
	})
	.superRefine(forbidMultipleAmbienceSources);

const updateProjectArchiveBodySchema = z.object({
	isArchived: z.boolean(),
});

const publicationPlatformSchema = z.enum([
	"tiktok",
	"youtube_short",
	"youtube",
]);
const publicationSyncStatusSchema = z.enum(["pending", "synced", "error"]);
const publicationMetricSchema = z.number().int().min(0).nullable().optional();
const publicationDateSchema = z
	.string()
	.datetime({ offset: true })
	.nullable()
	.optional();

const createProjectPublicationBodySchema = z.object({
	platform: publicationPlatformSchema,
	url: z.string().trim().url("L'URL de publication est invalide"),
	title: z.string().trim().max(160).nullable().optional(),
	publishedAt: publicationDateSchema,
	viewCount: publicationMetricSchema,
	likeCount: publicationMetricSchema,
	commentCount: publicationMetricSchema,
});

const updateProjectPublicationBodySchema = createProjectPublicationBodySchema
	.partial()
	.extend({
		syncStatus: publicationSyncStatusSchema.optional(),
		syncError: z.string().trim().max(500).nullable().optional(),
	});

const generateImagesBodySchema = z
	.object({
		imageProvider: imageProviderSchema.optional(),
		sceneIds: z.array(sceneIdSchema).max(10).optional(),
	})
	.optional()
	.default({});

const generateAudioBodySchema = z
	.object({
		sceneIds: z.array(sceneIdSchema).max(10).optional(),
	})
	.optional()
	.default({});

const regenerateImageBodySchema = z.object({
	imagePrompt: z.string().trim().min(1).max(5000).optional(),
	imageProvider: imageProviderSchema.optional(),
});

const regenerateVideoBodySchema = z.object({
	videoPrompt: z.string().trim().min(1).max(5000).optional(),
});

const generateVideosBodySchema = z
	.object({
		sceneIds: z.array(sceneIdSchema).max(10).optional(),
	})
	.optional()
	.default({});

function resolveRequestLanguage(reply: FastifyReply): AppLanguage {
	const header = reply.request.headers["accept-language"];
	const value = Array.isArray(header) ? header[0] : header;
	if (typeof value === "string" && value.toLowerCase().startsWith("en")) {
		return "en";
	}
	return "fr";
}

const LEGACY_VIDEO_ERROR_CODES: Record<string, ApiErrorCode> = {
	insufficient_credits: API_ERROR_CODES.insufficientCredits,
	"Vidéo introuvable": API_ERROR_CODES.videoNotFound,
	"Scène introuvable": API_ERROR_CODES.sceneNotFound,
	"Publication introuvable": API_ERROR_CODES.publicationNotFound,
	"Statut invalide": API_ERROR_CODES.invalidStatus,
	"Impossible de modifier les scènes pendant une génération en cours":
		API_ERROR_CODES.scenesLockedDuringGeneration,
	"Les images ne sont pas encore prêtes": API_ERROR_CODES.imagesNotReady,
	"Image requise pour générer la vidéo": API_ERROR_CODES.imageRequiredForVideo,
	"Aucune scène disponible pour l'assemblage":
		API_ERROR_CODES.noSceneAvailableForAssembly,
	"La narration est desactivee pour cette video":
		API_ERROR_CODES.narrationDisabledForVideo,
	"La narration est désactivée pour cette vidéo":
		API_ERROR_CODES.narrationDisabledForVideo,
	"Aucune scène valide à générer": API_ERROR_CODES.noValidSceneToGenerate,
	"Cette publication existe déjà pour ce projet":
		API_ERROR_CODES.duplicatePublication,
	"Ambiance introuvable": API_ERROR_CODES.ambienceNotFound,
	PROFILE_AUDIO_TRACK_NOT_FOUND: API_ERROR_CODES.profileAudioTrackNotFound,
	"Profil introuvable": API_ERROR_CODES.profileNotFound,
	"Aucun fichier n'a été envoyé.": API_ERROR_CODES.uploadMissingFile,
	"Le type de fichier envoyé n'est pas pris en charge.":
		API_ERROR_CODES.uploadInvalidFileType,
	"Your request was blocked by our moderation system.":
		API_ERROR_CODES.sensitivePrompt,
};

function translateApiError(reply: FastifyReply, code: ApiErrorCode) {
	return getApiErrorMessage(resolveRequestLanguage(reply), code);
}

function sendValidationError(reply: FastifyReply, error: z.ZodError) {
	const sensitivePromptIssue = error.issues.find(
		(issue) => issue.message === API_ERROR_CODES.sensitivePrompt,
	);
	if (sensitivePromptIssue) {
		return reply.status(400).send({
			error: translateApiError(reply, API_ERROR_CODES.sensitivePrompt),
			code: API_ERROR_CODES.sensitivePrompt,
			details: error.flatten().fieldErrors,
		});
	}

	return reply.status(400).send({
		error: translateApiError(reply, API_ERROR_CODES.validationError),
		code: API_ERROR_CODES.validationError,
		details: error.flatten().fieldErrors,
	});
}

function parseOrReply<T>(
	reply: FastifyReply,
	schema: z.ZodType<T>,
	input: unknown,
): T | null {
	const validation = schema.safeParse(input);
	if (!validation.success) {
		sendValidationError(reply, validation.error);
		return null;
	}
	return validation.data;
}

function sendRouteError(
	fastify: FastifyInstance,
	reply: FastifyReply,
	error: unknown,
) {
	const message = getErrorMessage(error);
	fastify.log.error({ err: error }, "Project route failed");

	if (isApiRouteError(error)) {
		return reply.status(error.statusCode ?? 400).send({
			error: translateApiError(reply, error.code),
			code: error.code,
		});
	}

	const legacyCode = LEGACY_VIDEO_ERROR_CODES[message];
	if (legacyCode) {
		const statusCodeByCode: Partial<Record<ApiErrorCode, number>> = {
			[API_ERROR_CODES.insufficientCredits]: 402,
			[API_ERROR_CODES.videoNotFound]: 404,
			[API_ERROR_CODES.sceneNotFound]: 404,
			[API_ERROR_CODES.publicationNotFound]: 404,
			[API_ERROR_CODES.ambienceNotFound]: 404,
			[API_ERROR_CODES.profileAudioTrackNotFound]: 404,
			[API_ERROR_CODES.profileNotFound]: 404,
			[API_ERROR_CODES.invalidStatus]: 409,
			[API_ERROR_CODES.scenesLockedDuringGeneration]: 409,
			[API_ERROR_CODES.imagesNotReady]: 409,
			[API_ERROR_CODES.imageRequiredForVideo]: 409,
			[API_ERROR_CODES.noSceneAvailableForAssembly]: 409,
			[API_ERROR_CODES.narrationDisabledForVideo]: 409,
			[API_ERROR_CODES.noValidSceneToGenerate]: 400,
			[API_ERROR_CODES.duplicatePublication]: 409,
			[API_ERROR_CODES.sensitivePrompt]: 400,
			[API_ERROR_CODES.decomposeFailed]: 422,
		};
		return reply.status(statusCodeByCode[legacyCode] ?? 400).send({
			error: translateApiError(reply, legacyCode),
			code: legacyCode,
		});
	}

	if (error && typeof error === "object" && "statusCode" in error) {
		const statusCode =
			typeof (error as { statusCode?: unknown }).statusCode === "number"
				? (error as { statusCode: number }).statusCode
				: 500;
		if (statusCode < 500) {
			return reply.status(statusCode).send({ error: message });
		}
	}

	return reply.status(500).send({
		error: translateApiError(reply, API_ERROR_CODES.serverError),
		code: API_ERROR_CODES.serverError,
	});
}

export async function projectRoutes(fastify: FastifyInstance) {
	const projectService = new ProjectService(fastify);

	fastify.get("/", async (request, reply) => {
		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const projects = await projectService.getAll(userId);
			return { data: projects };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{ Params: { id: string; characterId: string } }>(
		"/:id/characters/:characterId/reference-images",
		async (request, reply) => {
			const params = parseOrReply(
				reply,
				projectCharacterParamsSchema,
				request.params,
			);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				const file = await request.file();
				if (!file) {
					return reply.status(400).send({
						error: translateApiError(reply, API_ERROR_CODES.uploadMissingFile),
						code: API_ERROR_CODES.uploadMissingFile,
					});
				}

				const mimeType = imageUploadMimeSchema.safeParse(file.mimetype);
				if (!mimeType.success) {
					return reply.status(400).send({
						error: translateApiError(
							reply,
							API_ERROR_CODES.uploadInvalidFileType,
						),
						code: API_ERROR_CODES.uploadInvalidFileType,
					});
				}

				const buffer = await file.toBuffer();
				if (buffer.byteLength > PROJECT_CHARACTER_REFERENCE_MAX_SIZE_BYTES) {
					return reply.status(400).send({
						error: "Le fichier image dépasse la taille maximale autorisée.",
					});
				}

				const referenceImage =
					await projectService.uploadCharacterReferenceImage(
						params.id,
						userId,
						params.characterId,
						{
							buffer,
							fileName: file.filename,
							mimeType: file.mimetype,
							sizeBytes: buffer.byteLength,
						},
					);

				return reply.status(201).send({ data: referenceImage, success: true });
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.delete<{
		Params: { id: string; characterId: string; referenceImageId: string };
	}>(
		"/:id/characters/:characterId/reference-images/:referenceImageId",
		async (request, reply) => {
			const params = parseOrReply(
				reply,
				projectCharacterReferenceImageParamsSchema,
				request.params,
			);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.deleteCharacterReferenceImage(
					params.id,
					userId,
					params.characterId,
					params.referenceImageId,
				);
				return reply.status(204).send();
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{
		Params: { id: string };
		Body: {
			scenes: {
				duration: SceneDurationOption;
				id: string;
				narration: string;
			}[];
		};
	}>("/:id/preview-audio", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const project = await projectService.getById(params.id, userId);
			if (!project) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			const body = parseOrReply(reply, previewAudioBodySchema, request.body);
			if (!body) return;

			const results = await projectService.previewAudio(
				userId,
				body.scenes,
				params.id,
			);
			return { data: results };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{ Body: DecomposeProjectBody }>(
		"/decompose",
		async (request, reply) => {
			const body = parseOrReply(reply, decomposeBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				const result = await projectService.decompose(body, userId);
				return { data: result };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string }; Body: DecomposeProjectBody }>(
		"/:id/decompose",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, decomposeBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.enqueueDecompose(params.id, userId, body);
				return { data: { status: "decomposing" } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Body: GenerateStoryboardBody }>(
		"/storyboard/propose",
		async (request, reply) => {
			const body = parseOrReply(
				reply,
				generateStoryboardBodySchema,
				request.body,
			);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				const project = await projectService.generateAndCreateStoryboardDraft(
					userId,
					body,
				);
				return reply.status(201).send({ data: project });
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Body: CreateProjectDraftBody }>(
		"/draft",
		async (request, reply) => {
			const body = parseOrReply(
				reply,
				createProjectDraftBodySchema,
				request.body,
			);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				const project = await projectService.createDraft(userId, body);
				return { data: project };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/storyboard/generate",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.enqueueStoryboardGeneration(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Body: CreateProjectBody }>("/", async (request, reply) => {
		const body = parseOrReply(reply, createProjectBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const project = await projectService.create(userId, body);
			return reply.status(201).send({ data: project });
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateStoryboardProjectBody;
	}>("/:id/storyboard", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateStoryboardProjectBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateStoryboard(
				params.id,
				userId,
				body.storyboardScenes,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: CreateProjectBody;
	}>("/:id/rebuild", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, createProjectBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.rebuild(params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{ Params: { id: string } }>("/:id", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const project = await projectService.getById(params.id, userId);

			if (!project) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			return { data: project };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{ Params: { id: string } }>(
		"/:id/ai-calls",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				const aiCalls = await projectService.listAiCalls(params.id, userId);
				return { data: aiCalls };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/cancel-generation",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.cancelGeneration(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-images",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateImagesBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.generateImages(
					params.id,
					userId,
					body.sceneIds,
					body.imageProvider,
				);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-audio",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateAudioBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.generateAudio(params.id, userId, body.sceneIds);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-videos",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateVideosBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.generateVideos(params.id, userId, body.sceneIds);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{
		Params: { id: string; index: string };
		Body: { imagePrompt?: string; imageProvider?: "fal" | "openai" | "grok" };
	}>("/:id/scenes/:index/regenerate-image", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			regenerateImageBodySchema,
			request.body ?? {},
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.regenerateImage(
				params.id,
				userId,
				params.index,
				body.imagePrompt,
				body.imageProvider,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string; index: string };
		Body: { videoPrompt?: string };
	}>("/:id/scenes/:index/regenerate-video", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			regenerateVideoBodySchema,
			request.body ?? {},
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.regenerateVideo(
				params.id,
				userId,
				params.index,
				body.videoPrompt,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string; index: string };
	}>("/:id/scenes/:index/upload-image", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const file = await request.file();
			if (!file) {
				throw new ApiRouteError(API_ERROR_CODES.uploadMissingFile, 400);
			}

			const mimeType = imageUploadMimeSchema.safeParse(file.mimetype);
			if (!mimeType.success) {
				throw new ApiRouteError(API_ERROR_CODES.uploadInvalidFileType, 400);
			}

			const buffer = await file.toBuffer();
			await projectService.uploadSceneImage(
				params.id,
				userId,
				params.index,
				buffer,
				file.mimetype,
				file.filename,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string; index: string };
	}>("/:id/scenes/:index/upload-video", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const file = await request.file();
			if (!file) {
				throw new ApiRouteError(API_ERROR_CODES.uploadMissingFile, 400);
			}

			const mimeType = videoUploadMimeSchema.safeParse(file.mimetype);
			if (!mimeType.success) {
				throw new ApiRouteError(API_ERROR_CODES.uploadInvalidFileType, 400);
			}

			const buffer = await file.toBuffer();
			await projectService.uploadSceneVideo(
				params.id,
				userId,
				params.index,
				buffer,
				file.mimetype,
				file.filename,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string; index: string };
	}>("/:id/scenes/:index/download-last-frame", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.usePreviousSceneLastFrame(
				params.id,
				userId,
				params.index,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{
		Params: { id: string; index: string };
		Querystring: { asset: "image" | "video" | "audio" };
	}>("/:id/scenes/:index/download", async (request, reply) => {
		const params = parseOrReply(reply, sceneIndexParamsSchema, request.params);
		if (!params) return;
		const query = parseOrReply(reply, sceneDownloadQuerySchema, request.query);
		if (!query) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const asset = await projectService.downloadSceneAsset(
				params.id,
				userId,
				params.index,
				query.asset,
			);

			reply.header("Content-Type", asset.contentType);
			reply.header(
				"Content-Disposition",
				`attachment; filename="${asset.fileName}"`,
			);
			return reply.send(asset.buffer);
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{
		Params: { id: string };
		Querystring: { language?: "fr" | "en"; versionId?: string };
	}>("/:id/final-video/download", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const query = parseOrReply(
			reply,
			finalVideoDownloadQuerySchema,
			request.query,
		);
		if (!query) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const asset = await projectService.downloadFinalVideo(params.id, userId, {
				language: query.language,
				versionId: query.versionId,
			});

			reply.header("Content-Type", asset.contentType);
			reply.header(
				"Content-Disposition",
				`attachment; filename="${asset.fileName}"`,
			);
			return reply.send(asset.buffer);
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{ Params: { id: string } }>(
		"/:id/assemble",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.retryAssembly(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/retry-assembly",
		async (request, reply) => {
			const params = parseOrReply(reply, projectIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.retryAssembly(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.patch<{
		Params: { id: string };
		Body: UpdateProjectLastVisitedStepBody;
	}>("/:id/last-visited-step", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateLastVisitedStepBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateLastVisitedStep(
				params.id,
				userId,
				body.lastVisitedStep,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateProjectMetaBody;
	}>("/:id/meta", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, updateProjectMetaBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateMeta(params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateProjectSetupBody;
	}>("/:id/setup", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateProjectSetupBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateSetup(params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateProjectArchiveBody;
	}>("/:id/archive", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateProjectArchiveBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateArchiveState(
				params.id,
				userId,
				body.isArchived,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateProjectFavoriteBody;
	}>("/:id/favorite", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, updateFavoriteBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.updateFavorite(params.id, userId, body.isFavorite);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: CreateProjectPublicationBody;
	}>("/:id/publications", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			createProjectPublicationBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const publication = await projectService.createPublication(
				params.id,
				userId,
				body,
			);
			return reply.status(201).send({ data: publication });
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string; publicationId: string };
		Body: UpdateProjectPublicationBody;
	}>("/:id/publications/:publicationId", async (request, reply) => {
		const params = parseOrReply(reply, publicationParamsSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateProjectPublicationBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const publication = await projectService.updatePublication(
				params.id,
				params.publicationId,
				userId,
				body,
			);
			return { data: publication };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.delete<{ Params: { id: string; publicationId: string } }>(
		"/:id/publications/:publicationId",
		async (request, reply) => {
			const params = parseOrReply(
				reply,
				publicationParamsSchema,
				request.params,
			);
			if (!params) return;

			try {
				const { userId } = guardProjectAuthenticated(request, reply);
				await projectService.deletePublication(
					params.id,
					params.publicationId,
					userId,
				);
				return reply.status(204).send();
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.delete<{ Params: { id: string } }>("/:id", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			await projectService.delete(params.id, userId);
			return reply.status(204).send();
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: { scenes: DecomposedScene[] };
	}>("/:id/scenes", async (request, reply) => {
		const params = parseOrReply(reply, projectIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardProjectAuthenticated(request, reply);
			const project = await projectService.getById(params.id, userId);
			if (!project) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			const bodySchema = updateScenesBodySchema.superRefine((body, ctx) => {
				if (project.audioMode !== "none") {
					requireNarrationWhenEnabled(
						{ ...body, audioMode: project.audioMode },
						ctx,
					);
				}
			});
			const body = parseOrReply(reply, bodySchema, request.body);
			if (!body) return;

			await projectService.updateScenes(params.id, userId, body.scenes);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});
}
