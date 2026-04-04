import { fal } from "@fal-ai/client";
import type { VideoScene } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { generateImage } from "../../ai/video/generateImage";
import { generateVideo } from "../../ai/video/generateVideo";
import { generateAndStoreNarrationAudio } from "../video/audio.service";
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

// ─── Phase: generate images (parallel) ───────────────────────────────────────

async function runAudioPhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes: VideoScene[] = videoData.scenes as VideoScene[];
	await setVideoStatus(fastify, videoId, "generating_audio");

	let writeChain = Promise.resolve();
	function scheduleWrite() {
		writeChain = writeChain.then(() =>
			updateSceneInDb(fastify, videoId, [...scenes]),
		);
	}

	await Promise.all(
		scenes.map(async (scene, i) => {
			if (scene.audioUrl) return;

			scenes[i] = {
				...scene,
				status: "generating_audio",
				errorMessage: null,
			};
			scheduleWrite();

			try {
				const audio = await generateAndStoreNarrationAudio(
					fastify,
					userId,
					`${userId}/${videoId}/audio/${scene.id}.mp3`,
					scene.narration,
					scene.duration ?? 5,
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

			scheduleWrite();
		}),
	);

	await writeChain;
	await setVideoStatus(fastify, videoId, "audio_ready");
}

async function runImagePhase(fastify: FastifyInstance, videoId: string) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes: VideoScene[] = videoData.scenes as VideoScene[];
	await setVideoStatus(fastify, videoId, "generating_images");

	// Les écritures DB sont sérialisées pour éviter la race condition :
	// plusieurs Promise.all écrivant le tableau complet en même temps
	// → la dernière à arriver en DB écraserait les résultats des autres.
	let writeChain = Promise.resolve();
	function scheduleWrite() {
		writeChain = writeChain.then(() =>
			updateSceneInDb(fastify, videoId, [...scenes]),
		);
	}

	await Promise.all(
		scenes.map(async (scene, i) => {
			if (scene.status === "error") return;

			scenes[i] = { ...scene, status: "generating_image" };
			scheduleWrite();

			try {
				const imageUrl = await generateImage(
					scene.imagePrompt,
					fastify.config.FAKE_DATA,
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
			scheduleWrite();
		}),
	);

	// Attendre que toutes les écritures soient terminées avant de passer à images_ready
	await writeChain;
	await setVideoStatus(fastify, videoId, "images_ready");
}

// ─── Phase: generate videos (sequential) ─────────────────────────────────────

async function runVideoPhase(fastify: FastifyInstance, videoId: string) {
	const { data: videoData } = await fastify.supabase
		.from("videos")
		.select("scenes")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes: VideoScene[] = videoData.scenes as VideoScene[];

	// Mode mock : skip Kling, utilise generateVideo (qui gère FAKE_DATA)
	if (fastify.config.FAKE_DATA === "true") {
		await setVideoStatus(fastify, videoId, "generating_videos");

		for (let i = 0; i < scenes.length; i++) {
			// biome-ignore lint/style/noNonNullAssertion: array bounded by length
			const scene = scenes[i]!;
			scenes[i] = { ...scene, status: "generating_video" };
			await updateSceneInDb(fastify, videoId, scenes);

			const videoUrl = await generateVideo(
				scene.imageUrl ?? "",
				scene.duration ?? 5,
				fastify.config.FAKE_DATA,
			);
			scenes[i] = { ...scene, videoUrl, status: "done" };
			await updateSceneInDb(fastify, videoId, scenes);
		}

		await setVideoStatus(fastify, videoId, "videos_ready");
		fastify.log.info(
			`[MOCK] Video ${videoId} videos_ready — waiting for manual assembly`,
		);
		return;
	}

	await setVideoStatus(fastify, videoId, "generating_videos");

	for (let i = 0; i < scenes.length; i++) {
		// biome-ignore lint/style/noNonNullAssertion: array bounded by length
		const scene = scenes[i]!;
		if (!scene.imageUrl) continue;
		if (scene.status === "done" && scene.videoUrl) continue; // déjà traitée

		try {
			scenes[i] = { ...scene, status: "generating_video" };
			await updateSceneInDb(fastify, videoId, scenes);

			const duration = scene.duration ?? 5;
			const videoUrl = await generateVideo(
				scene.imageUrl,
				duration,
				fastify.config.FAKE_DATA,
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

			// Erreur fatale (auth, plan) — inutile de continuer sur les autres scènes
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

	const doneScenes = scenes.filter((s) => s.status === "done" && s.videoUrl);
	const allFailed = doneScenes.length === 0;

	if (allFailed) {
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
		`✅ Video phase finished — ${doneScenes.length}/${scenes.length} scenes OK — waiting for manual assembly`,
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

		// Guard: skip if already completed (stalled job replay)
		const { data: existing } = await fastify.supabase
			.from("videos")
			.select("status")
			.eq("id", videoId)
			.single();

		const terminalStatuses = ["done", "error"];
		const imagesDoneStatuses = [
			"images_ready",
			"generating_videos",
			"videos_ready",
			"assembling",
			"done",
			"error",
		];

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

		if (phase === "images") {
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
		fastify.supabase
			.from("videos")
			.update({ status: "error", error_message: err.message })
			.eq("id", videoId)
			.then(() => {})
			.catch(() => {});
	});

	fastify.log.info("Video worker started");
}
