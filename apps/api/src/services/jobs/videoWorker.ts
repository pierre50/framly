import { VIDEO_GENERATION_CANCEL_REQUESTED } from "@framly/shared";
import { fal } from "@fal-ai/client";
import type { VideoCharacter, VideoScene } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import {
	generateImage,
	type ImageGenerationProvider,
} from "../../ai/video/generateImage";
import { generateVideo } from "../../ai/video/generateVideo";
import { generateAndStoreNarrationAudio } from "../video/audio.service";
import {
	buildCancelledGenerationState,
	inferGenerationPhase,
	isVideoGenerationCancelRequested,
	type GenerationPhase,
} from "../video/generationCancellation";
import { normalizeScenes } from "../video/sceneNormalization";
import { getVideoQueue } from "./videoQueue";
import {
	finalizeVideoJob,
	heartbeatVideoJob,
	markVideoJobProcessing,
} from "./videoJobStore";

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function updateSceneInDb(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	await fastify.supabase.from("videos").update({ scenes }).eq("id", videoId);
}

async function uploadGeneratedImage(
	fastify: FastifyInstance,
	storagePath: string,
	buffer: Buffer,
	contentType: string,
): Promise<string> {
	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, buffer, {
			contentType,
			upsert: true,
		});

	if (error) throw error;

	const { data } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	return data.publicUrl;
}

async function uploadGeneratedVideo(
	fastify: FastifyInstance,
	storagePath: string,
	buffer: Buffer,
	contentType: string,
): Promise<string> {
	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, buffer, {
			contentType,
			upsert: true,
		});

	if (error) throw error;

	const { data } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	return data.publicUrl;
}

async function setVideoStatus(
	fastify: FastifyInstance,
	videoId: string,
	status: string,
	extra?: { error_message?: string },
) {
	await fastify.supabase
		.from("videos")
		.update({ status, ...extra })
		.eq("id", videoId);
}

async function isCancellationRequested(
	fastify: FastifyInstance,
	videoId: string,
): Promise<boolean> {
	const { data } = await fastify.supabase
		.from("videos")
		.select("error_message")
		.eq("id", videoId)
		.single();

	return isVideoGenerationCancelRequested(data?.error_message);
}

async function finalizeCancellation(
	fastify: FastifyInstance,
	videoId: string,
	phase: GenerationPhase,
	scenes: VideoScene[],
): Promise<void> {
	const cancelled = buildCancelledGenerationState(phase, scenes);

	await fastify.supabase
		.from("videos")
		.update({
			error_message: cancelled.errorMessage,
			scenes: cancelled.scenes,
			status: cancelled.status,
		})
		.eq("id", videoId);
}

// ─── Phase: audio ─────────────────────────────────────────────────────────────

async function runAudioPhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	sceneIds?: string[],
) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes, prompt, template, tone, language, status, audio_mode")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");
	if ((videoData.audio_mode ?? "narration") === "none") {
		if (videoData.status === "generating_audio") {
			await setVideoStatus(fastify, videoId, "pending");
		}
		return;
	}

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIds = sceneIds?.length ? new Set(sceneIds) : null;
	await setVideoStatus(fastify, videoId, "generating_audio");

	for (let i = 0; i < scenes.length; i++) {
		// biome-ignore lint/style/noNonNullAssertion: array bounded by length
		const scene = scenes[i]!;
		if (targetedSceneIds && !targetedSceneIds.has(scene.id)) continue;
		if (scene.audioUrl) continue;
		if (await isCancellationRequested(fastify, videoId)) {
			await finalizeCancellation(fastify, videoId, "audio", scenes);
			return;
		}

		scenes[i] = {
			...scene,
			status: "generating_audio",
			errorMessage: null,
		};
		await updateSceneInDb(fastify, videoId, scenes);

		try {
			const audio = await generateAndStoreNarrationAudio(
				fastify,
				userId,
				`${userId}/${videoId}/audio/${scene.id}.mp3`,
				scene.narration,
				scene.duration ?? 7,
				{
					language: videoData.language,
					tone: videoData.tone,
				},
			);

			scenes[i] = {
				...scene,
				narration: audio.narration,
				audioUrl: audio.audioUrl,
				audioDurationSeconds: audio.audioDurationSeconds,
				narrationFitStatus: audio.narrationFitStatus,
				narrationFitAttempts: audio.narrationFitAttempts,
				status: "pending",
				errorMessage: null,
			};
			fastify.log.info(`🎙  Scene ${scene.id} audio ready`);
		} catch (err) {
			fastify.log.error(err, `Scene ${scene.id} audio generation failed`);
			scenes[i] = {
				...scene,
				status: "error",
				errorMessage:
					err instanceof Error ? err.message : "Audio generation failed",
			};
		}

		await updateSceneInDb(fastify, videoId, scenes);
	}

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "audio", scenes);
		return;
	}

	const allAudioReady =
		scenes.length > 0 &&
		scenes.every((scene) => scene.audioUrl || scene.status === "error");

	await setVideoStatus(
		fastify,
		videoId,
		allAudioReady ? "audio_ready" : "pending",
		{ error_message: undefined },
	);
}

// ─── Phase: images ────────────────────────────────────────────────────────────

async function runImagePhase(
	fastify: FastifyInstance,
	videoId: string,
	imageProvider?: ImageGenerationProvider,
) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes, character, user_id")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);
	await setVideoStatus(fastify, videoId, "generating_images");

	const character =
		(videoData.character as VideoCharacter | null | undefined) ?? "none";
	if (character !== "none") {
		fastify.log.info(`👤 Using character LoRA: ${character}`);
	}

	for (let i = 0; i < scenes.length; i++) {
		// biome-ignore lint/style/noNonNullAssertion: array bounded by length
		const scene = scenes[i]!;
		if (scene.status === "error") continue;
		if (await isCancellationRequested(fastify, videoId)) {
			await finalizeCancellation(fastify, videoId, "images", scenes);
			return;
		}

		scenes[i] = { ...scene, status: "generating_image" };
		await updateSceneInDb(fastify, videoId, scenes);

		try {
			const imageAsset = await generateImage({
				imagePrompt: scene.imagePrompt,
				fakeData: fastify.config.FAKE_DATA,
				character,
				provider: imageProvider ?? fastify.config.IMAGE_PROVIDER,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				lowQuality: fastify.config.LOW_QUALITY === "true",
			});
			const imageUrl = imageAsset.buffer
				? await uploadGeneratedImage(
						fastify,
						`${videoData.user_id}/${videoId}/images/${scene.id}.png`,
						imageAsset.buffer,
						imageAsset.contentType ?? "image/png",
					)
				: imageAsset.url;
			if (!imageUrl) throw new Error("Aucune image générée");
			scenes[i] = { ...scene, imageUrl, status: "pending" };
			fastify.log.info(`🖼  Scene ${scene.id} image ready`);
		} catch (err) {
			fastify.log.error(err, `Scene ${scene.id} image generation failed`);
			scenes[i] = {
				...scene,
				status: "error",
				errorMessage:
					err instanceof Error ? err.message : "Image generation failed",
			};
		}

		await updateSceneInDb(fastify, videoId, scenes);
	}

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "images", scenes);
		return;
	}

	await setVideoStatus(fastify, videoId, "images_ready");
}

// ─── Phase: videos ────────────────────────────────────────────────────────────

async function runVideoPhase(fastify: FastifyInstance, videoId: string) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes, user_id")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);

	if (fastify.config.FAKE_DATA === "true") {
		await setVideoStatus(fastify, videoId, "generating_videos");

		for (let i = 0; i < scenes.length; i++) {
			// biome-ignore lint/style/noNonNullAssertion: array bounded by length
			const scene = scenes[i]!;
			scenes[i] = { ...scene, status: "generating_video" };
			await updateSceneInDb(fastify, videoId, scenes);

			const videoAsset = await generateVideo({
				imageUrl: scene.imageUrl ?? "",
				duration: scene.duration ?? 7,
				fakeData: fastify.config.FAKE_DATA,
				videoPrompt: scene.videoPrompt,
				provider: fastify.config.VIDEO_PROVIDER,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				lowQuality: fastify.config.LOW_QUALITY === "true",
			});
			const videoUrl = videoAsset.buffer
				? await uploadGeneratedVideo(
						fastify,
						`${videoData.user_id}/${videoId}/videos/${scene.id}.mp4`,
						videoAsset.buffer,
						videoAsset.contentType ?? "video/mp4",
					)
				: videoAsset.url;
			if (!videoUrl) throw new Error("Aucune vidéo générée");
			scenes[i] = { ...scene, videoUrl, status: "done" };
			await updateSceneInDb(fastify, videoId, scenes);
		}

		await setVideoStatus(fastify, videoId, "videos_ready");
		return;
	}

	await setVideoStatus(fastify, videoId, "generating_videos");

	for (let i = 0; i < scenes.length; i++) {
		// biome-ignore lint/style/noNonNullAssertion: array bounded by length
		const scene = scenes[i]!;
		if (!scene.imageUrl) continue;
		if (scene.status === "done" && scene.videoUrl) continue;
		if (await isCancellationRequested(fastify, videoId)) {
			await finalizeCancellation(fastify, videoId, "videos", scenes);
			return;
		}

		try {
			scenes[i] = { ...scene, status: "generating_video" };
			await updateSceneInDb(fastify, videoId, scenes);

			const videoAsset = await generateVideo({
				imageUrl: scene.imageUrl,
				duration: scene.duration ?? 7,
				fakeData: fastify.config.FAKE_DATA,
				videoPrompt: scene.videoPrompt,
				provider: fastify.config.VIDEO_PROVIDER,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				lowQuality: fastify.config.LOW_QUALITY === "true",
			});
			const videoUrl = videoAsset.buffer
				? await uploadGeneratedVideo(
						fastify,
						`${videoData.user_id}/${videoId}/videos/${scene.id}.mp4`,
						videoAsset.buffer,
						videoAsset.contentType ?? "video/mp4",
					)
				: videoAsset.url;
			if (!videoUrl) throw new Error("Aucune vidéo générée");
			scenes[i] = { ...scene, videoUrl, status: "done" };
			await updateSceneInDb(fastify, videoId, scenes);

			fastify.log.info(`🎥 Scene ${scene.id} video ready`);
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Video generation failed";
			fastify.log.error(err, `Scene ${scene.id} video generation failed`);

			scenes[i] = { ...scene, status: "error", errorMessage: message };
			await updateSceneInDb(fastify, videoId, scenes);

			const isFatal = /forbidden|unauthorized|403|401/i.test(message);
			if (isFatal) {
				fastify.log.error(
					`Fatal error on scene ${i}, aborting remaining scenes`,
				);
				for (let j = i + 1; j < scenes.length; j++) {
					const s = scenes[j];
					if (s && s.status !== "done") {
						scenes[j] = { ...s, status: "error", errorMessage: message };
					}
				}
				await updateSceneInDb(fastify, videoId, scenes);
				break;
			}
		}
	}

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "videos", scenes);
		return;
	}

	const doneScenes = scenes.filter((s) => s.status === "done" && s.videoUrl);

	if (doneScenes.length === 0) {
		await fastify.supabase
			.from("videos")
			.update({
				status: "error",
				error_message: "Toutes les scènes ont échoué",
			})
			.eq("id", videoId);
		return;
	}

	await setVideoStatus(fastify, videoId, "videos_ready");
	fastify.log.info(
		`✅ Video phase finished — ${doneScenes.length}/${scenes.length} scenes OK`,
	);
}

// ─── Worker setup ─────────────────────────────────────────────────────────────

export async function setupVideoWorker(fastify: FastifyInstance) {
	fal.config({ credentials: fastify.config.FAL_KEY });

	const queue = getVideoQueue();

	queue.process(async (job) => {
		const { videoId, phase } = job.data;
		const bullJobId = job.id.toString();

		fastify.log.info(
			`🎬 Video job ${job.id} started — videoId=${videoId} phase=${phase}`,
		);
		await markVideoJobProcessing(fastify, bullJobId);

		const { data: existing } = await fastify.supabase
			.from("videos")
			.select("status, error_message, scenes")
			.eq("id", videoId)
			.single();

		if (isVideoGenerationCancelRequested(existing?.error_message)) {
			const cancelPhase =
				inferGenerationPhase(existing?.status, normalizeScenes(existing?.scenes)) ??
				phase;
			await finalizeCancellation(
				fastify,
				videoId,
				cancelPhase,
				normalizeScenes(existing?.scenes),
			);
			await finalizeVideoJob(fastify, {
				bullJobId,
				status: "cancelled",
				errorMessage: "Job ignored because generation was already cancelled",
			});
			fastify.log.warn(`Video ${videoId} already cancel-requested, skipping job`);
			return { skipped: true };
		}

		const terminalStatuses = ["done", "error"];
		const imagesDoneStatuses = [
			"images_ready",
			"generating_videos",
			"videos_ready",
			"assembling",
			"done",
			"error",
		];
		const audioDoneStatuses = [
			"generating_images",
			"images_ready",
			"generating_videos",
			"videos_ready",
			"assembling",
			"done",
			"error",
		];

		if (phase === "audio" && audioDoneStatuses.includes(existing?.status)) {
			await finalizeVideoJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Video ${videoId} audio already done or beyond (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "images" && imagesDoneStatuses.includes(existing?.status)) {
			await finalizeVideoJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Video ${videoId} images already done (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "videos" && terminalStatuses.includes(existing?.status)) {
			await finalizeVideoJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Video ${videoId} already terminal (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "audio") {
			await heartbeatVideoJob(fastify, bullJobId);
			await runAudioPhase(
				fastify,
				videoId,
				job.data.userId,
				job.data.sceneIds,
			);
		} else if (phase === "images") {
			await heartbeatVideoJob(fastify, bullJobId);
			await runAudioPhase(fastify, videoId, job.data.userId);
			await heartbeatVideoJob(fastify, bullJobId);
			await runImagePhase(fastify, videoId, job.data.imageProvider);
		} else {
			await heartbeatVideoJob(fastify, bullJobId);
			await runVideoPhase(fastify, videoId);
		}

		await finalizeVideoJob(fastify, {
			bullJobId,
			status: "done",
			errorMessage: null,
		});

		return { phase };
	});

	queue.on("failed", (job, err) => {
		fastify.log.error({ err }, `❌ Video job ${job.id} failed`);
		const { videoId } = job.data;
		const bullJobId = job.id.toString();
		if (
			err instanceof Error &&
			err.message === VIDEO_GENERATION_CANCEL_REQUESTED
		) {
			void finalizeVideoJob(fastify, {
				bullJobId,
				status: "cancelled",
				errorMessage: err.message,
			});
			return;
		}
		void finalizeVideoJob(fastify, {
			bullJobId,
			status: "error",
			errorMessage: err.message,
		});
		fastify.supabase
			.from("videos")
			.update({ status: "error", error_message: err.message })
			.eq("id", videoId)
			.then(() => {});
	});

	fastify.log.info("Video worker started");
}
