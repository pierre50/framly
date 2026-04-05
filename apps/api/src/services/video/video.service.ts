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
	VIDEO_GENERATION_CANCEL_REQUESTED,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import type { TextGenerationProvider } from "../../ai/video/decomposePrompt";
import { decomposePrompt } from "../../ai/video/decomposePrompt";
import type { ImageGenerationProvider } from "../../ai/video/generateImage";
import { generateImage } from "../../ai/video/generateImage";
import { generateVideo } from "../../ai/video/generateVideo";
import { mapToCamel } from "../../utils/mapping";
import {
	enqueueVideoGeneration,
	getVideoQueueState,
	hasActiveVideoJob,
	removeQueuedVideoJobs,
} from "../jobs/videoQueue";
import {
	cancelOpenVideoJobs,
	failOpenVideoJobs,
	listOpenVideoJobs,
	type PersistedVideoJobPhase,
} from "../jobs/videoJobStore";
import { type AssembleScene, assembleAndStore } from "./assemble.service";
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

	private async uploadGeneratedImage(
		storagePath: string,
		buffer: Buffer,
		contentType: string,
	): Promise<string> {
		const { error } = await this.fastify.supabase.storage
			.from("videos")
			.upload(storagePath, buffer, {
				contentType,
				upsert: true,
			});

		if (error) throw error;

		const { data } = this.fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return data.publicUrl;
	}

	private async uploadGeneratedVideo(
		storagePath: string,
		buffer: Buffer,
		contentType: string,
	): Promise<string> {
		const { error } = await this.fastify.supabase.storage
			.from("videos")
			.upload(storagePath, buffer, {
				contentType,
				upsert: true,
			});

		if (error) throw error;

		const { data } = this.fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return data.publicUrl;
	}

	private async updateVideoStatusFromScenes(
		id: string,
		scenes: VideoScene[],
		phase: "images" | "videos",
	): Promise<void> {
		if (phase === "images") {
			const { data: videoMeta } = await this.fastify.supabase
				.from("videos")
				.select("audio_mode")
				.eq("id", id)
				.single();
			const fallbackStatus =
				(videoMeta?.audio_mode ?? "narration") === "none"
					? "pending"
					: "audio_ready";
			const hasReadyImages = scenes.some((scene) => !!scene.imageUrl);
			const allImagesReady =
				scenes.length > 0 &&
				scenes.every((scene) => !!scene.imageUrl || scene.status === "error");
			const allScenesErrored =
				scenes.length > 0 && scenes.every((scene) => scene.status === "error");

			await this.fastify.supabase
				.from("videos")
				.update({
					status:
						allScenesErrored && !hasReadyImages
							? "error"
							: allImagesReady
								? "images_ready"
								: fallbackStatus,
					error_message:
						allScenesErrored && !hasReadyImages
							? "Toutes les scènes ont échoué"
							: null,
				})
				.eq("id", id);
			return;
		}

		const hasReadyVideos = scenes.some(
			(scene) => scene.status === "done" && !!scene.videoUrl,
		);
		const allVideosReady =
			scenes.filter((scene) => scene.imageUrl).length > 0 &&
			scenes
				.filter((scene) => scene.imageUrl)
				.every((scene) => scene.status === "done" && !!scene.videoUrl);
		const allScenesErrored =
			scenes.filter((scene) => scene.imageUrl).length > 0 &&
			scenes
				.filter((scene) => scene.imageUrl)
				.every((scene) => scene.status === "error");

		await this.fastify.supabase
			.from("videos")
			.update({
				status:
					allScenesErrored && !hasReadyVideos
						? "error"
						: allVideosReady
							? "videos_ready"
							: "images_ready",
				error_message:
					allScenesErrored && !hasReadyVideos
						? "Toutes les scènes ont échoué"
						: null,
			})
			.eq("id", id);
	}

	private async cleanupPreviewAudio(
		userId: string,
		sceneIds: string[],
	): Promise<void> {
		if (sceneIds.length === 0) return;

		const previewAudioPaths = sceneIds.map(
			(sceneId) => `preview/${userId}/audio/${sceneId}.mp3`,
		);

		const { error } = await this.fastify.supabase.storage
			.from("videos")
			.remove(previewAudioPaths);

		if (error) {
			this.fastify.log.warn(
				{ error, userId, sceneIds },
				"Impossible de supprimer les audios preview",
			);
		}
	}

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
		if (profile.credits < 1) throw new Error("insufficient_credits");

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

		await this.fastify.supabase.rpc("consume_credit", {
			p_user_id: userId,
			p_video_id: video.id,
		});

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

	async generateImages(
		id: string,
		userId: string,
		imageProvider?: ImageGenerationProvider,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, audio_mode")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");
		if (!["pending", "images_ready"].includes(video.status))
			throw new Error("Statut invalide");
		const audioMode = video.audio_mode ?? "narration";

		await this.fastify.supabase
			.from("videos")
			.update({
				status: audioMode === "none" ? "generating_images" : "generating_audio",
				error_message: null,
			})
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "images",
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

	async generateVideos(id: string, userId: string): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("videos")
			.select("status, user_id, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) throw new Error("Vidéo introuvable");

		const scenes = normalizeScenes(video.scenes);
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
		const character =
			(videoData.character as VideoCharacter | null | undefined) ?? "none";

		scenes[sceneIndex] = {
			...scene,
			imagePrompt: nextImagePrompt,
			status: "generating_image",
			imageUrl: null,
			errorMessage: null,
		};
		await this.fastify.supabase
			.from("videos")
			.update({ scenes, error_message: null })
			.eq("id", id);
		await this.updateVideoStatusFromScenes(id, scenes, "images");

		try {
			const imageAsset = await generateImage({
				imagePrompt: nextImagePrompt,
				fakeData: this.fastify.config.FAKE_DATA,
				character,
				provider: imageProvider ?? this.fastify.config.IMAGE_PROVIDER,
				openaiApiKey: this.fastify.config.OPENAI_API_KEY,
				lowQuality: this.fastify.config.LOW_QUALITY === "true",
			});
			const imageUrl = imageAsset.buffer
				? await this.uploadGeneratedImage(
						`${userId}/${id}/images/${scene.id}.png`,
						imageAsset.buffer,
						imageAsset.contentType ?? "image/png",
					)
				: imageAsset.url;
			if (!imageUrl) throw new Error("Aucune image générée");
			scenes[sceneIndex] = {
				...scene,
				imagePrompt: nextImagePrompt,
				imageUrl,
				status: "pending",
				errorMessage: null,
			};
		} catch (err) {
			scenes[sceneIndex] = {
				...scene,
				imagePrompt: nextImagePrompt,
				status: "error",
				errorMessage:
					err instanceof Error ? err.message : "Image generation failed",
			};
		}

		await this.fastify.supabase.from("videos").update({ scenes }).eq("id", id);
		await this.updateVideoStatusFromScenes(id, scenes, "images");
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
			.update({ scenes, error_message: null })
			.eq("id", id);
		await this.updateVideoStatusFromScenes(id, scenes, "videos");

		try {
			const videoAsset = await generateVideo({
				imageUrl: scene.imageUrl,
				duration: scene.duration ?? 5,
				fakeData: this.fastify.config.FAKE_DATA,
				videoPrompt: nextVideoPrompt,
				provider: this.fastify.config.VIDEO_PROVIDER,
				openaiApiKey: this.fastify.config.OPENAI_API_KEY,
				lowQuality: this.fastify.config.LOW_QUALITY === "true",
			});
			const videoUrl = videoAsset.buffer
				? await this.uploadGeneratedVideo(
						`${videoData.user_id}/${id}/videos/${scene.id}.mp4`,
						videoAsset.buffer,
						videoAsset.contentType ?? "video/mp4",
					)
				: videoAsset.url;
			if (!videoUrl) throw new Error("Aucune vidéo générée");
			scenes[sceneIndex] = {
				...scene,
				videoPrompt: nextVideoPrompt,
				videoUrl,
				status: "done",
				errorMessage: null,
			};
		} catch (err) {
			scenes[sceneIndex] = {
				...scene,
				videoPrompt: nextVideoPrompt,
				status: "error",
				errorMessage:
					err instanceof Error ? err.message : "Video generation failed",
			};
		}

		await this.fastify.supabase.from("videos").update({ scenes }).eq("id", id);
		await this.updateVideoStatusFromScenes(id, scenes, "videos");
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
		const doneScenes = scenes
			.filter((s) => s.status === "done" && s.videoUrl)
			.sort((a, b) => a.order - b.order);

		if (doneScenes.length === 0)
			throw new Error("Aucune scène disponible pour l'assemblage");

		await this.fastify.supabase
			.from("videos")
			.update({ status: "assembling", error_message: null })
			.eq("id", id);

		const assembleScenes: AssembleScene[] = doneScenes.map((s) => ({
			videoUrl: s.videoUrl as string,
			audioUrl: s.audioUrl ?? null,
			order: s.order,
		}));
		const ambienceTrack = getAmbienceTrackById(videoData.ambience_track_id);

		try {
			const finalVideoUrl = await assembleAndStore(
				this.fastify,
				id,
				userId,
				assembleScenes,
				ambienceTrack?.url ?? null,
			);
			await this.cleanupPreviewAudio(
				userId,
				doneScenes.map((scene) => scene.id),
			);
			await this.fastify.supabase
				.from("videos")
				.update({ status: "done", final_video_url: finalVideoUrl })
				.eq("id", id);
		} catch (err) {
			await this.fastify.supabase
				.from("videos")
				.update({ status: "done", final_video_url: null })
				.eq("id", id);
			throw err;
		}
	}

	async cancelGeneration(id: string, userId: string): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("videos")
			.select("status, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) throw new Error("Vidéo introuvable");

		const phase = inferGenerationPhase(videoData.status, normalizeScenes(videoData.scenes));
		if (!phase) return;

		await this.fastify.supabase
			.from("videos")
			.update({ error_message: VIDEO_GENERATION_CANCEL_REQUESTED })
			.eq("id", id);

		await removeQueuedVideoJobs(id);
		await cancelOpenVideoJobs(this.fastify, id, phase as PersistedVideoJobPhase);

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
