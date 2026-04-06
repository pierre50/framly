import type {
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	UpdateVideoFavoriteBody,
	UpdateVideoLastVisitedStepBody,
} from "@framly/shared";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { guardAuthenticated } from "@/routes/guards/video.guards";
import { VideoService } from "@/services/video/video.service";
import { getErrorMessage } from "@/utils/utils";

const videoIdParamSchema = z.object({
	id: z.string().uuid("Identifiant de video invalide"),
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
	prompt: z.string().trim().min(1, "Le prompt est requis").max(5000),
	template: templateSchema,
	sceneCount: sceneCountSchema.optional(),
	targetDurationSeconds: targetDurationSchema.optional(),
	language: languageSchema,
	character: characterSchema,
	tone: toneSchema,
	visualStyle: visualStyleSchema.optional(),
	audioMode: audioModeSchema.optional(),
	subtitleEnabled: z.boolean().optional(),
	ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
});

const createVideoBodySchema = z
	.object({
		prompt: z.string().trim().min(1, "Le prompt est requis").max(5000),
		template: templateSchema,
		language: languageSchema,
		character: characterSchema,
		scenes: z.array(sceneSchema).min(1, "Les scenes sont requises").max(7),
		tone: toneSchema,
		visualStyle: visualStyleSchema.optional(),
		audioMode: audioModeSchema.optional(),
		targetDurationSeconds: targetDurationSchema.optional(),
		subtitleEnabled: z.boolean().optional(),
		ambienceTrackId: ambienceTrackIdSchema.nullable().optional(),
	})
	.superRefine(requireNarrationWhenEnabled);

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

function sendValidationError(reply: FastifyReply, error: z.ZodError) {
	return reply.status(400).send({
		error: "Erreur de validation",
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

	if (message === "insufficient_credits") {
		return reply.status(402).send({
			error: "Crédits insuffisants",
			code: "INSUFFICIENT_CREDITS",
		});
	}

	if (message === "Vidéo introuvable" || message === "Scène introuvable") {
		return reply.status(404).send({ error: message });
	}

	if (
		message === "Statut invalide" ||
		message ===
			"Impossible de modifier les scènes après le démarrage de la génération" ||
		message === "Les images ne sont pas encore prêtes" ||
		message === "Image requise pour générer la vidéo" ||
		message === "Aucune scène disponible pour l'assemblage" ||
		message === "La narration est desactivee pour cette video"
	) {
		return reply.status(409).send({ error: message });
	}

	if (message === "Aucune scène valide à générer") {
		return reply.status(400).send({ error: message });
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

	return reply.status(500).send({ error: "Erreur serveur" });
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
		const body = parseOrReply(reply, previewAudioBodySchema, request.body);
		if (!body) return;

		try {
			const { userId } = guardAuthenticated(request, reply);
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
				guardAuthenticated(request, reply);
				const scenes = await videoService.decompose(body);
				return { data: { scenes } };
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
				return reply.status(404).send({ error: "Vidéo introuvable" });
			}

			return { data: video };
		} catch (error: unknown) {
			return sendRouteError(fastify, reply, error);
		}
	});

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
				return reply.status(404).send({ error: "Vidéo introuvable" });
			}

			const bodySchema =
				video.audioMode === "none"
					? updateScenesBodySchema
					: updateScenesBodySchema.superRefine((body, ctx) => {
							requireNarrationWhenEnabled(
								{ ...body, audioMode: video.audioMode },
								ctx,
							);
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
