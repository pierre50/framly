import type { ImageGenerationProvider } from "../../ai/video/generateImage";
import Bull from "bull";
import type { FastifyInstance } from "fastify";

export interface VideoJobData {
	videoId: string;
	userId: string;
	phase: "audio" | "images" | "videos";
	sceneIds?: string[];
	imageProvider?: ImageGenerationProvider;
}

let fastifyInstance: FastifyInstance;
let videoQueue: Bull.Queue<VideoJobData>;

export function initializeVideoQueue(fastify: FastifyInstance) {
	fastifyInstance = fastify;
	videoQueue = new Bull<VideoJobData>("video-generate", fastify.config.REDIS_URL);
	fastify.log.info("Video queue initialized");
}

export async function enqueueVideoGeneration(
	data: VideoJobData,
): Promise<string> {
	if (!videoQueue) throw new Error("Video queue not initialized");

	const job = await videoQueue.add(data, {
		attempts: 1,
		removeOnComplete: true,
		removeOnFail: false,
	});

	return job.id.toString();
}

export function getVideoQueue(): Bull.Queue<VideoJobData> {
	if (!videoQueue) throw new Error("Video queue not initialized");
	return videoQueue;
}

export function getVideoFastify(): FastifyInstance {
	if (!fastifyInstance) throw new Error("Fastify not initialized");
	return fastifyInstance;
}

export async function removeQueuedVideoJobs(videoId: string): Promise<number> {
	if (!videoQueue) throw new Error("Video queue not initialized");

	const jobs = await videoQueue.getJobs(["waiting", "delayed", "paused"]);
	let removed = 0;

	for (const job of jobs) {
		if (job.data.videoId !== videoId) continue;
		await job.remove();
		removed += 1;
	}

	return removed;
}

export async function hasActiveVideoJob(videoId: string): Promise<boolean> {
	if (!videoQueue) throw new Error("Video queue not initialized");

	const jobs = await videoQueue.getJobs(["active"]);
	return jobs.some((job) => job.data.videoId === videoId);
}
