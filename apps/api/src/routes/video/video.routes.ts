import type {
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	UpdateVideoLastVisitedStepBody,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { guardAuthenticated } from "@/routes/guards/video.guards";
import { VideoService } from "@/services/video/video.service";
import { getErrorMessage } from "@/utils/utils";

export async function videoRoutes(fastify: FastifyInstance) {
	const videoService = new VideoService(fastify);

	fastify.get("/", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const videos = await videoService.getAll(userId);
			return { data: videos };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	fastify.post<{
		Body: {
			scenes: { duration: 5 | 7 | 10; id: string; narration: string }[];
			videoId: string;
		};
	}>("/preview-audio", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const { scenes, videoId } = request.body;

			if (!scenes?.length) {
				return reply.status(400).send({ error: "Les scènes sont requises" });
			}

			const results = await videoService.previewAudio(userId, scenes, videoId);
			return { data: results };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	fastify.post<{ Body: DecomposeVideoBody }>(
		"/decompose",
		async (request, reply) => {
			try {
				guardAuthenticated(request, reply);
				const body = request.body;

				if (!body.prompt?.trim()) {
					return reply.status(400).send({ error: "Le prompt est requis" });
				}

				const scenes = await videoService.decompose(body);
				return { data: { scenes } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.post<{ Body: CreateVideoBody }>("/", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const body = request.body;

			if (!body.prompt?.trim()) {
				return reply.status(400).send({ error: "Le prompt est requis" });
			}
			if (!body.scenes?.length) {
				return reply.status(400).send({ error: "Les scènes sont requises" });
			}

			const video = await videoService.create(userId, body);
			return reply.status(201).send({ data: video });
		} catch (error: unknown) {
			const message = getErrorMessage(error);

			if (message === "insufficient_credits") {
				return reply.status(402).send({
					error: "Crédits insuffisants",
					code: "INSUFFICIENT_CREDITS",
				});
			}

			return reply.status(500).send({ error: message });
		}
	});

	fastify.post<{
		Params: { id: string };
		Body: CreateVideoBody;
	}>("/:id/rebuild", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const body = request.body;

			if (!body.prompt?.trim()) {
				return reply.status(400).send({ error: "Le prompt est requis" });
			}
			if (!body.scenes?.length) {
				return reply.status(400).send({ error: "Les scènes sont requises" });
			}

			await videoService.rebuild(request.params.id, userId, body);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	fastify.get<{ Params: { id: string } }>("/:id", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const video = await videoService.getById(request.params.id, userId);

			if (!video) {
				return reply.status(404).send({ error: "Vidéo introuvable" });
			}

			return { data: video };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	/**
	 * POST /:id/generate-images — Lance la génération des images depuis l'étape pending
	 */
	fastify.post<{ Params: { id: string } }>(
		"/:id/cancel-generation",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.cancelGeneration(request.params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-images",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				const body =
					(request.body as { imageProvider?: "fal" | "openai" } | undefined) ??
					{};
				await videoService.generateImages(
					request.params.id,
					userId,
					body.imageProvider,
				);
				return { data: { ok: true } };
			} catch (error: unknown) {
				const message = getErrorMessage(error);
				if (message.includes("Statut invalide")) {
					return reply.status(409).send({ error: message });
				}
				return reply.status(500).send({ error: message });
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-audio",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				const body = (request.body as { sceneIds?: string[] } | undefined) ?? {};
				await videoService.generateAudio(
					request.params.id,
					userId,
					body.sceneIds,
				);
				return { data: { ok: true } };
			} catch (error: unknown) {
				const message = getErrorMessage(error);
				if (message.includes("Statut invalide")) {
					return reply.status(409).send({ error: message });
				}
				return reply.status(500).send({ error: message });
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/generate-videos",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.generateVideos(request.params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				const message = getErrorMessage(error);
				if (message.includes("pas encore prêtes")) {
					return reply.status(409).send({ error: message });
				}
				return reply.status(500).send({ error: message });
			}
		},
	);

	fastify.post<{
		Params: { id: string; index: string };
		Body: { imagePrompt?: string; imageProvider?: "fal" | "openai" };
	}>(
		"/:id/scenes/:index/regenerate-image",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				const sceneIndex = Number.parseInt(request.params.index, 10);

				if (Number.isNaN(sceneIndex)) {
					return reply.status(400).send({ error: "Index de scène invalide" });
				}

				await videoService.regenerateImage(
					request.params.id,
					userId,
					sceneIndex,
					request.body?.imagePrompt,
					request.body?.imageProvider,
				);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.post<{
		Params: { id: string; index: string };
		Body: { videoPrompt?: string };
	}>(
		"/:id/scenes/:index/regenerate-video",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				const sceneIndex = Number.parseInt(request.params.index, 10);

				if (Number.isNaN(sceneIndex)) {
					return reply.status(400).send({ error: "Index de scène invalide" });
				}

				await videoService.regenerateVideo(
					request.params.id,
					userId,
					sceneIndex,
					request.body?.videoPrompt,
				);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/assemble",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.retryAssembly(request.params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.post<{ Params: { id: string } }>(
		"/:id/retry-assembly",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				await videoService.retryAssembly(request.params.id, userId);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	fastify.patch<{
		Params: { id: string };
		Body: UpdateVideoLastVisitedStepBody;
	}>("/:id/last-visited-step", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const { lastVisitedStep } = request.body;

			if (
				typeof lastVisitedStep !== "number" ||
				lastVisitedStep < 1 ||
				lastVisitedStep > 5
			) {
				return reply.status(400).send({ error: "Étape invalide" });
			}

			await videoService.updateLastVisitedStep(
				request.params.id,
				userId,
				lastVisitedStep,
			);
			return { data: { ok: true } };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	fastify.delete<{ Params: { id: string } }>("/:id", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.delete(request.params.id, userId);
			return reply.status(204).send();
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	/**
	 * PATCH /:id/scenes — Met à jour les scènes avant la génération des images
	 */
	fastify.patch<{
		Params: { id: string };
		Body: { scenes: DecomposedScene[] };
	}>("/:id/scenes", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const { scenes } = request.body;

			if (!scenes?.length) {
				return reply.status(400).send({ error: "Les scènes sont requises" });
			}

			await videoService.updateScenes(request.params.id, userId, scenes);
			return { data: { ok: true } };
		} catch (error: unknown) {
			const message = getErrorMessage(error);
			if (message.includes("Impossible de modifier")) {
				return reply.status(409).send({ error: message });
			}
			return reply.status(500).send({ error: message });
		}
	});
}
