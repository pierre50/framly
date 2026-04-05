import Bull from "bull";
import type { FastifyInstance } from "fastify";
import type { ImageGenerationProvider } from "../../ai/video/generateImage";
import {
	createQueuedVideoJob,
	type PersistedVideoJobPhase,
} from "./videoJobStore";

export interface VideoJobData {
	videoId: string;
	userId: string;
	phase: "audio" | "images" | "videos" | "assemble";
	sceneIds?: string[];
	imageProvider?: ImageGenerationProvider;
}

let fastifyInstance: FastifyInstance;
let videoQueue: Bull.Queue<VideoJobData>;

export function initializeVideoQueue(fastify: FastifyInstance) {
	fastifyInstance = fastify;
	videoQueue = new Bull<VideoJobData>(
		"video-generate",
		fastify.config.REDIS_URL,
	);
	fastify.log.info("Video queue initialized");
}

export async function enqueueVideoGeneration(
	data: VideoJobData,
): Promise<string> {
	if (!videoQueue) throw new Error("Video queue not initialized");
	if (!fastifyInstance) throw new Error("Fastify not initialized");

	const job = await videoQueue.add(data, {
		attempts: 1,
		removeOnComplete: true,
		removeOnFail: false,
	});

	try {
		await createQueuedVideoJob(fastifyInstance, {
			videoId: data.videoId,
			bullJobId: job.id.toString(),
			phase: data.phase as PersistedVideoJobPhase,
			provider: data.imageProvider ?? null,
			meta: {
				sceneIds: data.sceneIds ?? [],
				userId: data.userId,
			},
		});
	} catch (error) {
		await job.remove().catch(() => undefined);
		throw error;
	}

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

export async function hasQueuedOrActiveVideoJob(
	videoId: string,
): Promise<boolean> {
	if (!videoQueue) throw new Error("Video queue not initialized");

	const jobs = await videoQueue.getJobs([
		"waiting",
		"delayed",
		"paused",
		"active",
	]);
	return jobs.some((job) => job.data.videoId === videoId);
}

export async function getVideoQueueState(videoId: string): Promise<{
	hasActiveJob: boolean;
	hasQueuedJob: boolean;
}> {
	if (!videoQueue) throw new Error("Video queue not initialized");

	const jobs = await videoQueue.getJobs([
		"waiting",
		"delayed",
		"paused",
		"active",
	]);
	let hasActiveJob = false;
	let hasQueuedJob = false;

	for (const job of jobs) {
		if (job.data.videoId !== videoId) continue;
		const state = await job.getState();
		if (state === "active") {
			hasActiveJob = true;
			continue;
		}
		if (state === "waiting" || state === "delayed" || state === "paused") {
			hasQueuedJob = true;
		}
	}

	return { hasActiveJob, hasQueuedJob };
}
