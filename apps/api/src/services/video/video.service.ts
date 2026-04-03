import type {
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	Video,
	VideoListItem,
	VideoScene,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import OpenAI from "openai";
import { decomposePrompt } from "../../ai/video/decomposePrompt";
import { generateImage } from "../../ai/video/generateImage";
import { mapToCamel } from "../../utils/mapping";
import { enqueueVideoGeneration } from "../jobs/videoQueue";

export class VideoService {
	constructor(private fastify: FastifyInstance) {}

	async getAll(userId: string): Promise<VideoListItem[]> {
		const { data, error } = await this.fastify.supabase
			.from("videos")
			.select(
				"id, status, template, prompt, created_at, updated_at, final_video_url",
			)
			.eq("user_id", userId)
			.order("created_at", { ascending: false })
			.limit(50);

		if (error) throw new Error(error.message);
		return mapToCamel<VideoListItem[]>(data);
	}

	async getById(id: string, userId: string): Promise<Video | null> {
		const { data, error } = await this.fastify.supabase
			.from("videos")
			.select("*")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (error) return null;
		return mapToCamel<Video>(data);
	}

	async decompose(payload: DecomposeVideoBody): Promise<DecomposedScene[]> {
		const openai = new OpenAI({ apiKey: this.fastify.config.OPENAI_API_KEY });
		const result = await decomposePrompt(
			payload.prompt,
			payload.template,
			payload.sceneCount,
			payload.language,
			payload.character,
			openai,
		);
		if (result.userError) throw new Error(result.userError);
		return result.scenes;
	}

	async create(userId: string, payload: CreateVideoBody): Promise<Video> {
		// Vérifie les crédits avant de créer
		const { data: profile, error: profileError } = await this.fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) throw new Error("Profil introuvable");
		if (profile.credits < 1) throw new Error("insufficient_credits");

		// Construit les scènes initiales depuis les scènes validées par l'utilisateur
		const scenes: VideoScene[] = payload.scenes.map((s) => ({
			...s,
			imageUrl: null,
			videoUrl: null,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { data, error } = await this.fastify.supabase
			.from("videos")
			.insert({
				user_id: userId,
				prompt: payload.prompt,
				template: payload.template,
				status: "pending",
				scenes,
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const video = mapToCamel<Video>(data);

		// Consomme 1 crédit via la fonction SQL sécurisée
		await this.fastify.supabase.rpc("consume_credit", {
			p_user_id: userId,
			p_video_id: video.id,
		});

		await enqueueVideoGeneration({
			videoId: video.id,
			userId,
			phase: "images",
		});

		return video;
	}

	async generateVideos(id: string, userId: string): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const scenes = (video.scenes ?? []) as VideoScene[];
		const allScenesHaveImages =
			scenes.length > 0 &&
			scenes.every((s) => s.imageUrl || s.status === "error");

		if (video.status !== "images_ready" && !allScenesHaveImages) {
			throw new Error("Les images ne sont pas encore prêtes");
		}

		await this.fastify.supabase
			.from("videos")
			.update({ status: "generating_videos" })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "videos",
		});
	}

	async regenerateImage(
		id: string,
		userId: string,
		sceneIndex: number,
	): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("scenes, user_id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const scenes: VideoScene[] = videoData.scenes as VideoScene[];
		const scene = scenes[sceneIndex];
		if (!scene) throw new Error("Scène introuvable");

		scenes[sceneIndex] = {
			...scene,
			status: "generating_image",
			imageUrl: null,
		};
		await this.fastify.supabase.from("videos").update({ scenes }).eq("id", id);

		try {
			const imageUrl = await generateImage(scene.imagePrompt);
			scenes[sceneIndex] = { ...scene, imageUrl, status: "pending" };
		} catch (err) {
			scenes[sceneIndex] = {
				...scene,
				status: "error",
				errorMessage:
					err instanceof Error ? err.message : "Image generation failed",
			};
		}

		await this.fastify.supabase.from("videos").update({ scenes }).eq("id", id);
	}

	async delete(id: string, userId: string): Promise<void> {
		// Vérifie que la vidéo appartient bien à l'utilisateur avant de supprimer
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const { error } = await this.fastify.supabase
			.from("videos")
			.delete()
			.eq("id", id);

		if (error) throw new Error(error.message);
	}
}
