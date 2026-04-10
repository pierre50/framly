import type {
	ApiErrorCode,
	AppLanguage,
	CreateProjectPublicationBody,
	CreateStoryboardProjectBody,
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	UpdateProjectPublicationBody,
	UpdateStoryboardProjectBody,
	UpdateVideoArchiveBody,
	UpdateVideoFavoriteBody,
	UpdateVideoMetaBody,
	UpdateVideoLastVisitedStepBody,
} from "@framly/shared";
import {
	API_ERROR_CODES,
	getApiErrorMessage,
} from "@framly/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { guardAuthenticated } from "@/routes/guards/video.guards";
import { VideoService } from "@/services/video/video.service";
import { isApiRouteError } from "@/utils/apiErrors";
import { getErrorMessage } from "@/utils/utils";

const videoIdParamSchema = z.object({
	id: z.string().uuid("Identifiant de video invalide"),
});

const publicationParamsSchema = z.object({
	id: z.string().uuid("Identifiant de video invalide"),
	publicationId: z.string().uuid("Identifiant de publication invalide"),
});

const sceneIndexParamsSchema = z.object({
	id: z.string().uuid("Identifiant de video invalide"),
	index: z.coerce.number().int().min(0, "Index de scene invalide"),
});

const sceneDurationSchema = z.union([
	z.literal(5),
	z.literal(7),
	z.literal(10),
]);
const VIDEO_PROMPT_MIN_LENGTH = 25;
const VIDEO_PROMPT_MAX_LENGTH = 5000;
const sceneCountSchema = z.union([
	z.literal(1),
	z.literal(2),
	z.literal(3),
	z.literal(4),
	z.literal(5),
	z.literal(6),
	z.literal(7),
]);
const targetDurationSchema = z.union([
	z.literal(15),
	z.literal(30),
	z.literal(45),
	z.literal(60),
]);
const templateSchema = z.enum(["educatif", "cinema", "anime"]);
const languageSchema = z.enum(["fr", "en"]);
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
	"editorial",
	"readable",
	"cinematic",
	"dream",
	"surreal",
]);
const subCategorySchema = z.enum([
	"auto",
	"knowledge_direct",
	"historical_reconstruction",
	"historical_power_shift",
	"historical_daily_life",
	"historical_battle_turning_point",
	"historical_empire_decline",
	"science_body_mechanism",
	"science_chain_reaction",
	"science_hidden_process",
	"science_scale_comparison",
	"science_disaster_process",
	"documentary_observation",
	"documentary_case_study",
	"documentary_material_process",
	"documentary_hidden_labor",
	"build_ground_up",
	"build_pool_project",
	"build_outdoor_feature",
	"build_structural_progress",
	"construction_build_progress",
	"construction_reveal",
	"before_after_extreme_contrast",
	"renovation_room_refresh",
	"renovation_kitchen_redesign",
	"renovation_bathroom_upgrade",
	"renovation_facade_refresh",
	"restoration_material_repair",
	"restoration_furniture",
	"restoration_vehicle",
	"restoration_metalwork",
	"restoration_object_detail",
	"makeover_space_upgrade",
	"makeover_personal_style",
	"makeover_desk_setup",
	"what_if_world_simulation",
	"what_if_historical_divergence",
	"what_if_visual_punchline",
	"mashup_world_collision",
	"mashup_character_swap",
	"absurd_grounded_gag",
	"absurd_deadpan_escalation",
	"body_visible_symptom",
	"body_survival_breakdown",
	"body_internal_deterioration",
	"mental_perception_drift",
	"mental_loop_routine",
	"pov_day_in_life",
	"pov_profession_experience",
	"pov_urbex_exploration",
	"dreamcore_empty_drift",
	"dreamcore_childhood_space",
	"liminal_architecture",
	"liminal_poolrooms",
	"weirdcore_broken_logic",
	"weirdcore_symbolic_clutter",
	"analog_horror_recovered_threat",
	"analog_horror_emergency_broadcast",
	"archive_vhs_found_document",
	"archive_vhs_training_tape",
	"ps2_forgotten_level",
	"ps2_boss_arena",
	"disposable_film_lived_memory",
	"disposable_film_night_out",
	"editorial_fashion_tableau",
	"editorial_product_glamour",
]);
const audioModeSchema = z.enum(["narration", "none"]);
const ambienceTrackIdSchema = z.enum([
	"limanal-voicemod",
	"bleach-slowed",
	"swimming-flawed-mangoes",
	"where-is-my-mind-slowed",
	"idea-22",
	"dramamine-flawed-mangoes",
	"dont-stop-slowed",
	"backrooms-lovely-bastards",
	"warm-nights-xori",
	"temporex-numbers",
	"burning-memory",
	"aquatic-ambience",
	"7-weeks-3-days",
]);
const imageProviderSchema = z.enum(["fal", "openai"]);

const sceneSchema = z.object({
	id: z.string().uuid("Identifiant de scene invalide"),
	order: z.number().int().min(0).max(20),
	narration: z.string().trim().max(5000),
	sceneKeyword: z.string().trim().max(500).nullable().optional(),
	visualSubject: z.string().trim().max(500).nullable().optional(),
	discoveryPoint: z.string().trim().max(500).nullable().optional(),
	motionBeat: z.string().trim().max(500).nullable().optional(),
	locationAnchor: z.string().trim().max(500).nullable().optional(),
	transitionType: z
		.enum(["enter", "approach", "observe", "discover", "escalate", "reveal", "payoff"])
		.nullable()
		.optional(),
	sceneSignals: z
		.record(z.string().trim().max(64), z.string().trim().max(500).nullable())
		.nullable()
		.optional(),
	imagePrompt: z.string().trim().max(5000),
	videoPrompt: z.string().trim().max(5000),
	duration: sceneDurationSchema,
	promptQualityScore: z.number().min(0).max(100).nullable().optional(),
	promptQualityWarnings: z.array(z.string().trim().max(500)).nullable().optional(),
	promptRepairApplied: z.boolean().nullable().optional(),
	audioUrl: z.string().url().nullable().optional(),
	audioDurationSeconds: z.number().positive().max(300).nullable().optional(),
	narrationFitStatus: z
		.enum(["ok", "too_short", "too_long"])
		.nullable()
		.optional(),
	narrationFitAttempts: z.number().int().min(0).max(10).nullable().optional(),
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

const previewAudioBodySchema = z.object({
	scenes: z
		.array(
			z.object({
				id: z.string().uuid("Identifiant de scene invalide"),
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

const decomposeBodySchema = z.object({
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
				order: z.number().int().min(1).max(7),
				duration: sceneDurationSchema,
				brief: z.string().trim().min(1).max(1500),
			}),
		)
		.min(1)
		.max(7)
		.optional(),
	language: languageSchema,
	character: characterSchema,
	tone: toneSchema,
	visualStyle: visualStyleSchema.optional(),
	subCategory: subCategorySchema.optional(),
	audioMode: audioModeSchema.optional(),
	keepSourceAudioWhenAvailable: z.boolean().optional(),
	subtitleEnabled: z.boolean().optional(),
	ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
});

const storyboardSceneBriefSchema = z.object({
	id: z.string().uuid("Identifiant de scene invalide").optional(),
	order: z.number().int().min(1).max(7),
	duration: sceneDurationSchema,
	brief: z.string().trim().min(1, "La description de scene est requise").max(1500),
});

const createVideoBodySchema = z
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
		character: characterSchema,
		scenes: z.array(sceneSchema).min(1, "Les scenes sont requises").max(7),
			tone: toneSchema,
			visualStyle: visualStyleSchema.optional(),
			subCategory: subCategorySchema.optional(),
			audioMode: audioModeSchema.optional(),
			keepSourceAudioWhenAvailable: z.boolean().optional(),
			targetDurationSeconds: targetDurationSchema.optional(),
			subtitleEnabled: z.boolean().optional(),
			ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
			decomposeTraceGroupId: z.string().uuid().optional(),
	})
	.superRefine(requireNarrationWhenEnabled);

const createStoryboardProjectBodySchema = z.object({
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
	character: characterSchema,
	tone: toneSchema,
	visualStyle: visualStyleSchema.optional(),
	subCategory: subCategorySchema.optional(),
	audioMode: audioModeSchema.optional(),
	keepSourceAudioWhenAvailable: z.boolean().optional(),
	targetDurationSeconds: targetDurationSchema.optional(),
	subtitleEnabled: z.boolean().optional(),
	ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
	decomposeTraceGroupId: z.string().uuid().optional(),
	storyboardScenes: z.array(storyboardSceneBriefSchema).min(1).max(7),
});

const updateStoryboardProjectBodySchema = z.object({
	storyboardScenes: z.array(storyboardSceneBriefSchema).min(1).max(7),
});

const updateScenesBodySchema = z.object({
	scenes: z.array(sceneSchema).min(1, "Les scenes sont requises").max(7),
});

const updateLastVisitedStepBodySchema = z.object({
	lastVisitedStep: z.union([
		z.literal(1),
		z.literal(2),
		z.literal(3),
		z.literal(4),
		z.literal(5),
	]),
});

const updateFavoriteBodySchema = z.object({
	isFavorite: z.boolean(),
});

const updateVideoMetaBodySchema = z.object({
	title: z.string().trim().min(1, "Le nom du projet est requis").max(80),
});

const updateVideoArchiveBodySchema = z.object({
	isArchived: z.boolean(),
});

const publicationPlatformSchema = z.enum(["tiktok", "youtube_short", "youtube"]);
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

const updateProjectPublicationBodySchema =
	createProjectPublicationBodySchema.partial().extend({
		syncStatus: publicationSyncStatusSchema.optional(),
		syncError: z.string().trim().max(500).nullable().optional(),
	});

const generateImagesBodySchema = z
	.object({
		imageProvider: imageProviderSchema.optional(),
		sceneIds: z
			.array(z.string().uuid("Identifiant de scene invalide"))
			.max(7)
			.optional(),
	})
	.optional()
	.default({});

const generateAudioBodySchema = z
	.object({
		sceneIds: z
			.array(z.string().uuid("Identifiant de scene invalide"))
			.max(7)
			.optional(),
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
		sceneIds: z
			.array(z.string().uuid("Identifiant de scene invalide"))
			.max(7)
			.optional(),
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
	"Image requise pour générer la vidéo":
		API_ERROR_CODES.imageRequiredForVideo,
	"Aucune scène disponible pour l'assemblage":
		API_ERROR_CODES.noSceneAvailableForAssembly,
	"La narration est desactivee pour cette video":
		API_ERROR_CODES.narrationDisabledForVideo,
	"La narration est désactivée pour cette vidéo":
		API_ERROR_CODES.narrationDisabledForVideo,
	"Aucune scène valide à générer":
		API_ERROR_CODES.noValidSceneToGenerate,
	"Cette publication existe déjà pour ce projet":
		API_ERROR_CODES.duplicatePublication,
	"Ambiance introuvable": API_ERROR_CODES.ambienceNotFound,
	"Profil introuvable": API_ERROR_CODES.profileNotFound,
};

function translateApiError(reply: FastifyReply, code: ApiErrorCode) {
	return getApiErrorMessage(resolveRequestLanguage(reply), code);
}

function sendValidationError(reply: FastifyReply, error: z.ZodError) {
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
	fastify.log.error({ err: error }, "Video route failed");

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
			[API_ERROR_CODES.profileNotFound]: 404,
			[API_ERROR_CODES.invalidStatus]: 409,
			[API_ERROR_CODES.scenesLockedDuringGeneration]: 409,
			[API_ERROR_CODES.imagesNotReady]: 409,
			[API_ERROR_CODES.imageRequiredForVideo]: 409,
			[API_ERROR_CODES.noSceneAvailableForAssembly]: 409,
			[API_ERROR_CODES.narrationDisabledForVideo]: 409,
			[API_ERROR_CODES.noValidSceneToGenerate]: 400,
			[API_ERROR_CODES.duplicatePublication]: 409,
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

export async function videoRoutes(fastify: FastifyInstance) {
	const videoService = new VideoService(fastify);

	fastify.get("/", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const videos = await videoService.getAll(userId);
			return { data: videos };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: { scenes: { duration: 5 | 7 | 10; id: string; narration: string }[] };
	}>("/:id/preview-audio", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			const video = await videoService.getById(params.id, userId);
			if (!video) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			const body = parseOrReply(reply, previewAudioBodySchema, request.body);
			if (!body) return;

			const results = await videoService.previewAudio(
				userId,
				body.scenes,
				params.id,
			);
			return { data: results };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{ Body: DecomposeVideoBody }>(
		"/decompose",
		async (request, reply) => {
			const body = parseOrReply(reply, decomposeBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				const result = await videoService.decompose(body, userId);
				return { data: result };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Body: CreateStoryboardProjectBody }>(
		"/storyboard",
		async (request, reply) => {
			const body = parseOrReply(
				reply,
				createStoryboardProjectBodySchema,
				request.body,
			);
			if (!body) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				const video = await videoService.createStoryboardDraft(userId, body);
				return reply.status(201).send({ data: video });
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Body: CreateVideoBody }>("/", async (request, reply) => {
		const body = parseOrReply(reply, createVideoBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			const video = await videoService.create(userId, body);
			return reply.status(201).send({ data: video });
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateStoryboardProjectBody;
	}>("/:id/storyboard", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateStoryboardProjectBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.updateStoryboard(params.id, userId, body.storyboardScenes);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: CreateVideoBody;
	}>("/:id/rebuild", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, createVideoBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.rebuild(params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{ Params: { id: string } }>("/:id", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			const video = await videoService.getById(params.id, userId);

			if (!video) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			return { data: video };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.get<{ Params: { id: string } }>(
		"/:id/ai-calls",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				const aiCalls = await videoService.listAiCalls(params.id, userId);
				return { data: aiCalls };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/cancel-generation",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.cancelGeneration(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-images",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateImagesBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.generateImages(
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
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateAudioBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.generateAudio(params.id, userId, body.sceneIds);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-videos",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;
			const body = parseOrReply(reply, generateVideosBodySchema, request.body);
			if (!body) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.generateVideos(params.id, userId, body.sceneIds);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{
		Params: { id: string; index: string };
		Body: { imagePrompt?: string; imageProvider?: "fal" | "openai" };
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
			const { userId } = guardAuthenticated(request, reply);
			await videoService.regenerateImage(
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
			const { userId } = guardAuthenticated(request, reply);
			await videoService.regenerateVideo(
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

	fastify.post<{ Params: { id: string } }>(
		"/:id/assemble",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.retryAssembly(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/retry-assembly",
		async (request, reply) => {
			const params = parseOrReply(reply, videoIdParamSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.retryAssembly(params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return sendRouteError(fastify, reply, error);
			}
		},
	);

	fastify.patch<{
		Params: { id: string };
		Body: UpdateVideoLastVisitedStepBody;
	}>("/:id/last-visited-step", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			updateLastVisitedStepBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.updateLastVisitedStep(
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
		Body: UpdateVideoMetaBody;
	}>("/:id/meta", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, updateVideoMetaBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.updateMeta(params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateVideoArchiveBody;
	}>("/:id/archive", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, updateVideoArchiveBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.updateArchiveState(params.id, userId, body.isArchived);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: UpdateVideoFavoriteBody;
	}>("/:id/favorite", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(reply, updateFavoriteBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.updateFavorite(params.id, userId, body.isFavorite);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: CreateProjectPublicationBody;
	}>("/:id/publications", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;
		const body = parseOrReply(
			reply,
			createProjectPublicationBodySchema,
			request.body,
		);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			const publication = await videoService.createPublication(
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
			const { userId } = guardAuthenticated(request, reply);
			const publication = await videoService.updatePublication(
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
			const params = parseOrReply(reply, publicationParamsSchema, request.params);
			if (!params) return;

			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.deletePublication(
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
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.delete(params.id, userId);
			return reply.status(204).send();
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

	fastify.patch<{
		Params: { id: string };
		Body: { scenes: DecomposedScene[] };
	}>("/:id/scenes", async (request, reply) => {
		const params = parseOrReply(reply, videoIdParamSchema, request.params);
		if (!params) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
			const video = await videoService.getById(params.id, userId);
			if (!video) {
				return reply.status(404).send({
					error: translateApiError(reply, API_ERROR_CODES.videoNotFound),
					code: API_ERROR_CODES.videoNotFound,
				});
			}

			const bodySchema = updateScenesBodySchema.superRefine((body, ctx) => {
				if (video.audioMode !== "none") {
					requireNarrationWhenEnabled(
						{ ...body, audioMode: video.audioMode },
						ctx,
					);
				}
			});
			const body = parseOrReply(reply, bodySchema, request.body);
			if (!body) return;

			await videoService.updateScenes(params.id, userId, body.scenes);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});
}
