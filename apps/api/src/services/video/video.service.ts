import type {
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	UpdateVideoLastVisitedStepBody,
	Video,
	VideoAudioMode,
	VideoCharacter,
	VideoLanguage,
	VideoListItem,
	VideoScene,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	getAmbienceTrackById,
	normalizeVideoVisualStyle,
	VIDEO_PROJECT_CREDIT_COST,
	VIDEO_GENERATION_CANCEL_REQUESTED,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import type { TextGenerationProvider } from "../../ai/video/decomposePrompt";
import { decomposePrompt } from "../../ai/video/decomposePrompt";
import type { ImageGenerationProvider } from "../../ai/video/generateImage";
import { mapToCamel } from "../../utils/mapping";
import {
	cancelOpenVideoJobs,
	failOpenVideoJobs,
	listOpenVideoJobs,
	type PersistedVideoJobPhase,
} from "../jobs/videoJobStore";
import {
	enqueueVideoGeneration,
	getVideoQueueState,
	hasActiveVideoJob,
	removeQueuedVideoJobs,
} from "../jobs/videoQueue";
import { generateAndStoreNarrationAudio } from "./audio.service";
import {
	buildCancelledGenerationState,
	buildInterruptedGenerationState,
	inferGenerationPhase,
} from "./generationCancellation";
import { normalizeScenes } from "./sceneNormalization";
import { resolveImagePrompt, resolveVideoPrompt } from "./scenePrompts";

export class VideoService {
	constructor(private fastify: FastifyInstance) {}

	private static readonly ORPHAN_JOB_GRACE_MS = 45_000;
	private static readonly QUEUED_JOB_GRACE_MS = 5 * 60_000;
	private static readonly ORPHAN_JOB_MESSAGE =
		"Le worker a perdu ce job. Relance la generation pour reprendre.";

	private getJobReferenceTime(
		job: Awaited<ReturnType<typeof listOpenVideoJobs>>[number],
	): number {
		return new Date(
			job.last_heartbeat_at ??
				job.started_at ??
				job.updated_at ??
				job.created_at,
		).getTime();
	}

	private getNormalizedVisualStyle(
		visualStyle: VideoVisualStyle | null | undefined,
	): VideoVisualStyle {
		return normalizeVideoVisualStyle(visualStyle);
	}

	private async recoverOrphanedGeneration(video: Video): Promise<boolean> {
		const phase = inferGenerationPhase(video.status, video.scenes);
		if (!phase) return false;

		const queueState = await getVideoQueueState(video.id);
		if (queueState.hasActiveJob) {
			return false;
		}

		const openJobs = await listOpenVideoJobs(this.fastify, video.id);
		const phaseJobs = openJobs.filter((job) => job.phase === phase);
		const freshestTimestamp =
			phaseJobs.length > 0
				? Math.max(...phaseJobs.map((job) => this.getJobReferenceTime(job)))
				: new Date(video.updatedAt).getTime();

		if (Date.now() - freshestTimestamp < VideoService.ORPHAN_JOB_GRACE_MS) {
			return false;
		}

		if (
			queueState.hasQueuedJob &&
			Date.now() - freshestTimestamp < VideoService.QUEUED_JOB_GRACE_MS
		) {
			return false;
		}

		if (queueState.hasQueuedJob) {
			await removeQueuedVideoJobs(video.id);
		}

		if (phaseJobs.length > 0) {
			await failOpenVideoJobs(
				this.fastify,
				video.id,
				VideoService.ORPHAN_JOB_MESSAGE,
				phase as PersistedVideoJobPhase,
			);
		}

		const nextState = buildInterruptedGenerationState(
			phase,
			video.scenes,
			VideoService.ORPHAN_JOB_MESSAGE,
		);

		await this.fastify.supabase
			.from("videos")
			.update({
				status: nextState.status,
				error_message: nextState.errorMessage,
				scenes: nextState.scenes,
			})
			.eq("id", video.id);

		return true;
	}

	private resolveAmbienceTrackId(trackId: string | null | undefined) {
		if (!trackId) return null;
		const track = getAmbienceTrackById(trackId);
		if (!track) throw new Error("Ambiance introuvable");
		return track.id;
	}

	private async wasCreditConsumedForVideo(userId: string, videoId: string) {
		const { data, error } = await this.fastify.supabase
			.from("credit_transactions")
			.select("id")
			.eq("user_id", userId)
			.eq("video_id", videoId)
			.eq("reason", "video_generated")
			.maybeSingle();

		if (error) throw error;
		return Boolean(data);
	}

	async getAll(userId: string): Promise<VideoListItem[]> {
		const { data, error } = await this.fastify.supabase
			.from("videos")
			.select(
				"id, status, template, prompt, created_at, updated_at, final_video_url, is_favorite",
			)
			.eq("user_id", userId)
			.order("created_at", { ascending: false })
			.limit(50);

		if (error) throw new Error(error.message);
		return mapToCamel<VideoListItem[]>(data);
	}

	async getById(id: string, userId: string): Promise<Video | null> {
		const fetchVideo = async () => {
			const { data, error } = await this.fastify.supabase
				.from("videos")
				.select("*")
				.eq("id", id)
				.eq("user_id", userId)
				.single();

			if (error) return null;
			const video = mapToCamel<Video>(data);
			return {
				...video,
				scenes: normalizeScenes(video.scenes),
			};
		};

		const video = await fetchVideo();
		if (!video) return null;

		const recovered = await this.recoverOrphanedGeneration(video);
		if (!recovered) return video;

		return fetchVideo();
	}

	async decompose(payload: DecomposeVideoBody): Promise<DecomposedScene[]> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const result = await decomposePrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			language: payload.language as VideoLanguage,
			character: payload.character as VideoCharacter,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: (payload.audioMode ?? "narration") as VideoAudioMode,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
		});
		if (result.userError) throw new Error(result.userError);
		return result.scenes;
	}

	async previewAudio(
		userId: string,
		scenes: { id: string; narration: string; duration: 5 | 7 | 10 }[],
		videoId: string,
	): Promise<
		{
			audioDurationSeconds: number;
			audioUrl: string;
			id: string;
			narration: string;
			narrationFitAttempts: number;
			narrationFitStatus: "ok" | "too_short" | "too_long";
		}[]
	> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("tone, language")
			.eq("id", videoId)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const results = await Promise.all(
			scenes.map(async (scene) => {
				const audio = await generateAndStoreNarrationAudio(
					this.fastify,
					userId,
					`preview/${userId}/audio/${scene.id}.mp3`,
					scene.narration,
					scene.duration,
					{
						language: videoData.language,
						tone: videoData.tone,
					},
				);
				return { id: scene.id, ...audio };
			}),
		);

		return results;
	}

	async updateScenes(
		id: string,
		userId: string,
		scenes: DecomposedScene[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, prompt, template, character, visual_style")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");
		if (video.status !== "pending")
			throw new Error(
				"Impossible de modifier les scènes après le démarrage de la génération",
			);

		const updatedScenes: VideoScene[] = scenes.map((s) => ({
			...s,
			imagePrompt: resolveImagePrompt(s, {
				template: video.template,
				character: video.character,
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				visualStyle: video.visual_style,
			}),
			imageUrl: null,
			videoUrl: null,
			audioUrl: s.audioUrl ?? null,
			audioDurationSeconds: s.audioDurationSeconds ?? null,
			narrationFitStatus: s.narrationFitStatus ?? null,
			narrationFitAttempts: s.narrationFitAttempts ?? null,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { error } = await this.fastify.supabase
			.from("videos")
			.update({ scenes: updatedScenes })
			.eq("id", id);

		if (error) throw new Error(error.message);
	}

	async create(userId: string, payload: CreateVideoBody): Promise<Video> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const { data: profile, error: profileError } = await this.fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) throw new Error("Profil introuvable");
		if (profile.credits < VIDEO_PROJECT_CREDIT_COST) {
			throw new Error("insufficient_credits");
		}

		const scenes: VideoScene[] = payload.scenes.map((s) => ({
			...s,
			imagePrompt: resolveImagePrompt(s, {
				template: payload.template,
				character: payload.character,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				visualStyle,
			}),
			imageUrl: null,
			videoUrl: null,
			audioUrl: s.audioUrl ?? null,
			audioDurationSeconds: s.audioDurationSeconds ?? null,
			narrationFitStatus: s.narrationFitStatus ?? null,
			narrationFitAttempts: s.narrationFitAttempts ?? null,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { data, error } = await this.fastify.supabase
			.from("videos")
			.insert({
				user_id: userId,
				prompt: payload.prompt,
				template: payload.template,
				character: payload.character,
				language: payload.language,
				last_visited_step: 1,
				scene_count: payload.scenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: payload.audioMode ?? "narration",
				subtitle_enabled: payload.subtitleEnabled ?? false,
				ambience_track_id: this.resolveAmbienceTrackId(payload.ambienceTrackId),
				tone: payload.tone,
				status: "pending",
				scenes,
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const video = mapToCamel<Video>(data);
		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: video.id,
			},
		);

		if (consumeError) {
			const creditWasConsumed = await this.wasCreditConsumedForVideo(
				userId,
				video.id,
			);

			if (!creditWasConsumed) {
				await this.fastify.supabase.from("videos").delete().eq("id", video.id);
			}

			throw new Error(consumeError.message);
		}

		return video;
	}

	async rebuild(
		id: string,
		userId: string,
		payload: CreateVideoBody,
	): Promise<void> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const scenes: VideoScene[] = payload.scenes.map((scene) => ({
			...scene,
			imagePrompt: resolveImagePrompt(scene, {
				template: payload.template,
				character: payload.character,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(scene, {
				visualStyle,
			}),
			imageUrl: null,
			videoUrl: null,
			audioUrl: scene.audioUrl ?? null,
			audioDurationSeconds: scene.audioDurationSeconds ?? null,
			narrationFitStatus: scene.narrationFitStatus ?? null,
			narrationFitAttempts: scene.narrationFitAttempts ?? null,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { error } = await this.fastify.supabase
			.from("videos")
			.update({
				prompt: payload.prompt,
				template: payload.template,
				language: payload.language,
				character: payload.character,
				last_visited_step: 1,
				scene_count: payload.scenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: payload.audioMode ?? "narration",
				subtitle_enabled: payload.subtitleEnabled ?? false,
				ambience_track_id: this.resolveAmbienceTrackId(payload.ambienceTrackId),
				tone: payload.tone,
				scenes,
				status: "pending",
				error_message: null,
				final_video_url: null,
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async updateLastVisitedStep(
		id: string,
		userId: string,
		lastVisitedStep: UpdateVideoLastVisitedStepBody["lastVisitedStep"],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const { error } = await this.fastify.supabase
			.from("videos")
			.update({ last_visited_step: lastVisitedStep })
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async updateFavorite(
		id: string,
		userId: string,
		isFavorite: boolean,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const { error } = await this.fastify.supabase
			.from("videos")
			.update({
				is_favorite: isFavorite,
				updated_at: new Date().toISOString(),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async generateImages(
		id: string,
		userId: string,
		sceneIds?: string[],
		imageProvider?: ImageGenerationProvider,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, audio_mode, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");
		if (!["pending", "images_ready"].includes(video.status))
			throw new Error("Statut invalide");
		const audioMode = video.audio_mode ?? "narration";
		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];

		if (sceneIds && validSceneIds.length === 0) {
			throw new Error("Aucune scène valide à générer");
		}

		await this.fastify.supabase
			.from("videos")
			.update({
				status:
					audioMode === "none" || validSceneIds.length > 0
						? "generating_images"
						: "generating_audio",
				error_message: null,
			})
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "images",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
			imageProvider: imageProvider ?? this.fastify.config.IMAGE_PROVIDER,
		});
	}

	async generateAudio(
		id: string,
		userId: string,
		sceneIds?: string[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, scenes, audio_mode")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");
		if ((video.audio_mode ?? "narration") === "none") {
			throw new Error("La narration est desactivee pour cette video");
		}
		if (!["pending", "audio_ready"].includes(video.status)) {
			throw new Error("Statut invalide");
		}

		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];

		if (sceneIds && validSceneIds.length === 0) {
			throw new Error("Aucune scène valide à générer");
		}

		await this.fastify.supabase
			.from("videos")
			.update({ status: "generating_audio", error_message: null })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "audio",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
		});
	}

	async generateVideos(
		id: string,
		userId: string,
		sceneIds?: string[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];
		const allScenesHaveImages =
			scenes.length > 0 &&
			scenes.every((s) => s.imageUrl || s.status === "error");
		const allTargetScenesHaveImages =
			validSceneIds.length > 0 &&
			validSceneIds.every((sceneId) =>
				scenes.some((scene) => scene.id === sceneId && !!scene.imageUrl),
			);

		if (sceneIds && validSceneIds.length === 0) {
			throw new Error("Aucune scène valide à générer");
		}

		if (
			validSceneIds.length > 0
				? !allTargetScenesHaveImages
				: video.status !== "images_ready" && !allScenesHaveImages
		) {
			throw new Error("Les images ne sont pas encore prêtes");
		}

		await this.fastify.supabase
			.from("videos")
			.update({ status: "generating_videos", error_message: null })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "videos",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
		});
	}

	async regenerateImage(
		id: string,
		userId: string,
		sceneIndex: number,
		imagePrompt?: string,
		imageProvider?: ImageGenerationProvider,
	): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("scenes, user_id, character, prompt, visual_style")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const scenes = normalizeScenes(videoData.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) throw new Error("Scène introuvable");
		const nextImagePrompt = resolveImagePrompt(
			{
				narration: scene.narration,
				imagePrompt: imagePrompt ?? scene.imagePrompt,
			},
			{
				character:
					(videoData.character as VideoCharacter | null | undefined) ?? "none",
				visualStyle: videoData.visual_style ?? "none",
				sourcePrompt:
					(videoData.prompt as string | null | undefined) ?? scene.narration,
			},
		);
		scenes[sceneIndex] = {
			...scene,
			imagePrompt: nextImagePrompt,
			status: "generating_image",
			imageUrl: null,
			errorMessage: null,
		};
		await this.fastify.supabase
			.from("videos")
			.update({ scenes, error_message: null, final_video_url: null })
			.eq("id", id);
		await this.fastify.supabase
			.from("videos")
			.update({ status: "generating_images" })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "images",
			sceneIds: [scene.id],
			imageProvider: imageProvider ?? this.fastify.config.IMAGE_PROVIDER,
		});
	}

	async regenerateVideo(
		id: string,
		userId: string,
		sceneIndex: number,
		videoPrompt?: string,
	): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("scenes, user_id, visual_style")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const scenes = normalizeScenes(videoData.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) throw new Error("Scène introuvable");
		if (!scene.imageUrl) throw new Error("Image requise pour générer la vidéo");
		const nextVideoPrompt = resolveVideoPrompt(
			{
				videoPrompt: videoPrompt ?? scene.videoPrompt,
			},
			{ visualStyle: videoData.visual_style ?? "none" },
		);

		scenes[sceneIndex] = {
			...scene,
			videoPrompt: nextVideoPrompt,
			status: "generating_video",
			videoUrl: null,
			errorMessage: null,
		};
		await this.fastify.supabase
			.from("videos")
			.update({ scenes, error_message: null, final_video_url: null })
			.eq("id", id);
		await this.fastify.supabase
			.from("videos")
			.update({ status: "generating_videos" })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "videos",
			sceneIds: [scene.id],
		});
	}

	async retryAssembly(id: string, userId: string): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("scenes, status, ambience_track_id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const scenes = normalizeScenes(videoData.scenes);
		const doneScenes = scenes.filter(
			(scene) => scene.status === "done" && scene.videoUrl,
		);

		if (doneScenes.length === 0) {
			throw new Error("Aucune scène disponible pour l'assemblage");
		}

		await this.fastify.supabase
			.from("videos")
			.update({
				status: "assembling",
				error_message: null,
				final_video_url: null,
			})
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "assemble",
		});
	}

	async cancelGeneration(id: string, userId: string): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("status, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const phase = inferGenerationPhase(
			videoData.status,
			normalizeScenes(videoData.scenes),
		);
		if (!phase) return;

		await this.fastify.supabase
			.from("videos")
			.update({ error_message: VIDEO_GENERATION_CANCEL_REQUESTED })
			.eq("id", id);

		await removeQueuedVideoJobs(id);
		await cancelOpenVideoJobs(
			this.fastify,
			id,
			phase as PersistedVideoJobPhase,
		);

		if (await hasActiveVideoJob(id)) {
			return;
		}

		const scenes = normalizeScenes(videoData.scenes);
		const cancelled = buildCancelledGenerationState(phase, scenes);

		await this.fastify.supabase
			.from("videos")
			.update({
				error_message: cancelled.errorMessage,
				scenes: cancelled.scenes,
				status: cancelled.status,
			})
			.eq("id", id);
	}

	async delete(id: string, userId: string): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const { data: files } = await this.fastify.supabase.storage
			.from("videos")
			.list(`${userId}/${id}`);

		if (files && files.length > 0) {
			const paths = files.map((f) => `${userId}/${id}/${f.name}`);
			await this.fastify.supabase.storage.from("videos").remove(paths);
		}

		const { error } = await this.fastify.supabase
			.from("videos")
			.delete()
			.eq("id", id);

		if (error) throw new Error(error.message);
	}
}
