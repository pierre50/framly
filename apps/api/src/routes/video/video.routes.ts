import type { CreateVideoBody, DecomposeVideoBody } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { guardAuthenticated } from "@/routes/guards/project.guards";
import { VideoService } from "@/services/video/video.service";
import { getErrorMessage } from "@/utils/utils";

export async function videoRoutes(fastify: FastifyInstance) {
	const videoService = new VideoService(fastify);

	/**
	 * GET / — Liste les vidéos de l'utilisateur
	 */
	fastify.get("/", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			const videos = await videoService.getAll(userId);
			return { data: videos };
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});

	/**
	 * POST /decompose — Décompose un prompt en scènes (sans créer de vidéo, sans crédit)
	 */
	fastify.post<{ Body: DecomposeVideoBody }>("/decompose", async (request, reply) => {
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
	});

	/**
	 * POST / — Crée une vidéo avec les scènes validées et lance la génération d'images
	 */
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
				return reply
					.status(402)
					.send({ error: "Crédits insuffisants", code: "INSUFFICIENT_CREDITS" });
			}

			return reply.status(500).send({ error: message });
		}
	});

	/**
	 * GET /:id — Récupère une vidéo avec ses scènes
	 */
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
	 * POST /:id/generate-videos — Lance la génération vidéo après validation des images
	 */
	fastify.post<{ Params: { id: string } }>("/:id/generate-videos", async (request, reply) => {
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
	});

	/**
	 * POST /:id/scenes/:index/regenerate-image — Regénère l'image d'une scène spécifique
	 */
	fastify.post<{ Params: { id: string; index: string } }>(
		"/:id/scenes/:index/regenerate-image",
		async (request, reply) => {
			try {
				const { userId } = guardAuthenticated(request, reply);
				const sceneIndex = Number.parseInt(request.params.index, 10);

				if (Number.isNaN(sceneIndex)) {
					return reply.status(400).send({ error: "Index de scène invalide" });
				}

				await videoService.regenerateImage(request.params.id, userId, sceneIndex);
				return { data: { ok: true } };
			} catch (error: unknown) {
				return reply.status(500).send({ error: getErrorMessage(error) });
			}
		},
	);

	/**
	 * DELETE /:id — Supprime une vidéo
	 */
	fastify.delete<{ Params: { id: string } }>("/:id", async (request, reply) => {
		try {
			const { userId } = guardAuthenticated(request, reply);
			await videoService.delete(request.params.id, userId);
			return reply.status(204).send();
		} catch (error: unknown) {
			return reply.status(500).send({ error: getErrorMessage(error) });
		}
	});
}
