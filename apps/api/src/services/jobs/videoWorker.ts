import { VIDEO_GENERATION_CANCEL_REQUESTED } from "@framly/shared";
import { fal } from "@fal-ai/client";
import type { VideoCharacter, VideoScene } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { generateImage } from "../../ai/video/generateImage";
import { generateVideo } from "../../ai/video/generateVideo";
import { generateAndStoreNarrationAudio } from "../video/audio.service";
import {
	buildCancelledGenerationState,
	getGenerationPhaseFromStatus,
	isVideoGenerationCancelRequested,
	type GenerationPhase,
} from "../video/generationCancellation";
import { normalizeScenes } from "../video/sceneNormalization";
import { getVideoQueue } from "./videoQueue";

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function updateSceneInDb(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	await fastify.supabase.from("videos").update({ scenes }).eq("id", videoId);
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
		.select("scenes, prompt, template, tone")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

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
					originalPrompt: videoData.prompt,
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

async function runImagePhase(fastify: FastifyInstance, videoId: string) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes, character")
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
			const imageUrl = await generateImage(
				scene.imagePrompt,
				fastify.config.FAKE_DATA,
				character,
			);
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
		.select("scenes")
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

			const videoUrl = await generateVideo(
				scene.imageUrl ?? "",
				scene.duration ?? 7,
				fastify.config.FAKE_DATA,
				scene.videoPrompt,
			);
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

			const videoUrl = await generateVideo(
				scene.imageUrl,
				scene.duration ?? 7,
				fastify.config.FAKE_DATA,
				scene.videoPrompt, // prompt spécifique à la scène, généré par GPT
			);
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

		fastify.log.info(
			`🎬 Video job ${job.id} started — videoId=${videoId} phase=${phase}`,
		);

		const { data: existing } = await fastify.supabase
			.from("videos")
			.select("status, error_message, scenes")
			.eq("id", videoId)
			.single();

		if (isVideoGenerationCancelRequested(existing?.error_message)) {
			const cancelPhase =
				getGenerationPhaseFromStatus(existing?.status) ?? phase;
			await finalizeCancellation(
				fastify,
				videoId,
				cancelPhase,
				normalizeScenes(existing?.scenes),
			);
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
			fastify.log.warn(
				`Video ${videoId} audio already done or beyond (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "images" && imagesDoneStatuses.includes(existing?.status)) {
			fastify.log.warn(
				`Video ${videoId} images already done (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "videos" && terminalStatuses.includes(existing?.status)) {
			fastify.log.warn(
				`Video ${videoId} already terminal (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "audio") {
			await runAudioPhase(
				fastify,
				videoId,
				job.data.userId,
				job.data.sceneIds,
			);
		} else if (phase === "images") {
			await runAudioPhase(fastify, videoId, job.data.userId);
			await runImagePhase(fastify, videoId);
		} else {
			await runVideoPhase(fastify, videoId);
		}

		return { phase };
	});

	queue.on("failed", (job, err) => {
		fastify.log.error({ err }, `❌ Video job ${job.id} failed`);
		const { videoId } = job.data;
		if (
			err instanceof Error &&
			err.message === VIDEO_GENERATION_CANCEL_REQUESTED
		) {
			return;
		}
		fastify.supabase
			.from("videos")
			.update({ status: "error", error_message: err.message })
			.eq("id", videoId)
			.then(() => {});
	});

	fastify.log.info("Video worker started");
}
