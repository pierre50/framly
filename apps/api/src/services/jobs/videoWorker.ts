import { fal } from "@fal-ai/client";
import type { VideoScene } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { generateImage } from "../../ai/video/generateImage";
import { assembleAndStore } from "../video/assemble.service";
import { getVideoQueue } from "./videoQueue";

// ─── FAL model IDs ──────────────────────────────────────────────────────────
const FAL_KLING_MODEL_HQ = "fal-ai/kling-video/v2/master/image-to-video";
const FAL_KLING_MODEL_LQ = "fal-ai/kling-video/v1/standard/image-to-video";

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

// ─── Pexels mock video fetch ──────────────────────────────────────────────────

const PEXELS_QUERIES = ["lifestyle", "nature", "city", "business", "travel"];

async function fetchPexelsVideoUrl(apiKey: string): Promise<string> {
	const query =
		PEXELS_QUERIES[Math.floor(Math.random() * PEXELS_QUERIES.length)];
	const res = await fetch(
		`https://api.pexels.com/videos/search?query=${query}&per_page=15&orientation=portrait`,
		{ headers: { Authorization: apiKey } },
	);

	const data = (await res.json()) as {
		videos?: {
			video_files?: {
				quality: string;
				link: string;
				width: number;
				height: number;
			}[];
		}[];
	};

	const videos = data.videos ?? [];
	const video = videos[Math.floor(Math.random() * videos.length)];

	const file =
		video?.video_files?.find((f) => f.width === 1080 && f.height === 1920) ?? // portrait HD exact
		video?.video_files?.find((f) => f.quality === "hd") ?? // fallback hd
		video?.video_files?.[0]; // fallback absolu

	if (!file?.link) throw new Error("No Pexels video found");
	return file.link;
}

// ─── FAL video generation (Kling 2.0 image-to-video) ─────────────────────────

interface KlingOutput {
	video: { url: string };
}

async function generateVideo(
	imageUrl: string,
	duration: 5 | 7 | 10,
): Promise<string> {
	// Kling only supports "5" and "10"
	const klingDuration: "5" | "10" = duration <= 5 ? "5" : "10";
	const model =
		process.env.LOW_QUALITY === "true"
			? FAL_KLING_MODEL_LQ
			: FAL_KLING_MODEL_HQ;

	const result = await fal.subscribe(model, {
		input: {
			image_url: imageUrl,
			prompt: "Cinematic slow camera movement, smooth motion, high quality",
			duration: klingDuration,
		},
	});

	const output = result.data as KlingOutput;
	const videoUrl = output?.video?.url;
	if (!videoUrl)
		throw new Error(`No video URL returned by FAL for image: ${imageUrl}`);
	return videoUrl;
}

// ─── Phase: generate images (parallel) ───────────────────────────────────────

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
			scenes[i] = { ...scene, status: "generating_image" };
			scheduleWrite();

			try {
				const imageUrl = await generateImage(scene.imagePrompt);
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

// ─── Phase: generate videos (sequential) + assemble ──────────────────────────

async function runVideoPhase(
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

	// Mode mock : skip Kling, utilise de vraies vidéos Pexels puis assemble
	if (fastify.config.FAKE_DATA === "true") {
		await setVideoStatus(fastify, videoId, "generating_videos");

		for (let i = 0; i < scenes.length; i++) {
			// biome-ignore lint/style/noNonNullAssertion: array bounded by length
			const scene = scenes[i]!;
			scenes[i] = { ...scene, status: "generating_video" };
			await updateSceneInDb(fastify, videoId, scenes);

			await new Promise((r) => setTimeout(r, 4000 + Math.random() * 3000));
			const videoUrl = await fetchPexelsVideoUrl(
				fastify.config.PEXELS_API_KEY,
			).catch(() => scene.imageUrl ?? "");
			scenes[i] = { ...scene, videoUrl, status: "done" };
			await updateSceneInDb(fastify, videoId, scenes);
		}

		const mockScenes = scenes;

		let finalVideoUrl: string | undefined;
		try {
			await setVideoStatus(fastify, videoId, "assembling");
			const clipUrls = mockScenes
				.sort((a, b) => a.order - b.order)
				.map((s) => s.videoUrl as string);
			finalVideoUrl = await assembleAndStore(
				fastify,
				videoId,
				userId,
				clipUrls,
			);
			fastify.log.info(`[MOCK] Final video assembled: ${finalVideoUrl}`);
		} catch (err) {
			fastify.log.error(err, "[MOCK] Assembly failed");
		}

		await fastify.supabase
			.from("videos")
			.update({ status: "done", final_video_url: finalVideoUrl ?? null })
			.eq("id", videoId);
		fastify.log.info(`[MOCK] Video ${videoId} marked done`);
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
			const videoUrl = await generateVideo(scene.imageUrl, duration);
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

	// Assemble
	const doneScenes = scenes.filter((s) => s.status === "done" && s.videoUrl);
	const allFailed = doneScenes.length === 0;

	let finalVideoUrl: string | undefined;

	if (!allFailed) {
		try {
			await setVideoStatus(fastify, videoId, "assembling");
			const clipUrls = doneScenes
				.sort((a, b) => a.order - b.order)
				.map((s) => s.videoUrl as string);

			finalVideoUrl = await assembleAndStore(
				fastify,
				videoId,
				userId,
				clipUrls,
			);
			fastify.log.info(`🎬 Final video assembled: ${finalVideoUrl}`);
		} catch (err) {
			fastify.log.error(
				err,
				"Assembly failed — saving scenes without final video",
			);
		}
	}

	await fastify.supabase
		.from("videos")
		.update({
			status: allFailed ? "error" : "done",
			final_video_url: finalVideoUrl ?? null,
			error_message: allFailed ? "Toutes les scènes ont échoué" : null,
		})
		.eq("id", videoId);

	fastify.log.info(
		`✅ Video phase finished — ${doneScenes.length}/${scenes.length} scenes OK`,
	);
}

// ─── Worker setup ─────────────────────────────────────────────────────────────

export async function setupVideoWorker(fastify: FastifyInstance) {
	fal.config({ credentials: fastify.config.FAL_KEY });

	const queue = getVideoQueue();

	queue.process(async (job) => {
		const { videoId, userId, phase } = job.data;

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
			await runImagePhase(fastify, videoId);
		} else {
			await runVideoPhase(fastify, videoId, userId);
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
