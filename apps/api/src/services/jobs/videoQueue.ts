import Bull from "bull";
import type { FastifyInstance } from "fastify";

export interface VideoJobData {
	videoId: string;
	userId: string;
	phase: "audio" | "images" | "videos";
	sceneIds?: string[];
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
