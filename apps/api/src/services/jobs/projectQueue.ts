import Bull from "bull";
import type { FastifyInstance } from "fastify";
import type { StoryboardSceneBrief } from "@framly/shared";
import type { ImageGenerationProvider } from "../../ai/project/generateImage";
import {
	createQueuedProjectJob,
	type PersistedProjectJobPhase,
} from "./projectJobStore";

export interface DecomposeJobParams {
	prompt: string;
	template: string;
	sceneCount?: number;
	targetDurationSeconds?: number;
	sceneBriefs?: StoryboardSceneBrief[];
	language: string;
	tone: string;
	visualStyle: string;
	audioMode: string;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId?: string | null;
}

export interface ProjectJobData {
	projectId: string;
	userId: string;
	phase: "audio" | "images" | "videos" | "assemble" | "decompose" | "storyboard";
	sceneIds?: string[];
	imageProvider?: ImageGenerationProvider;
	decomposeParams?: DecomposeJobParams;
}

let fastifyInstance: FastifyInstance;
let projectQueue: Bull.Queue<ProjectJobData>;

export function initializeProjectQueue(fastify: FastifyInstance) {
	fastifyInstance = fastify;
	projectQueue = new Bull<ProjectJobData>(
		"video-generate",
		fastify.config.REDIS_URL,
	);
	fastify.log.info("Project queue initialized");
}

export async function enqueueProjectGeneration(
	data: ProjectJobData,
): Promise<string> {
	if (!projectQueue) throw new Error("Project queue not initialized");
	if (!fastifyInstance) throw new Error("Fastify not initialized");

	const job = await projectQueue.add(data, {
		attempts: 1,
		removeOnComplete: true,
		removeOnFail: false,
	});

	try {
		await createQueuedProjectJob(fastifyInstance, {
			projectId: data.projectId,
			bullJobId: job.id.toString(),
			phase: data.phase,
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

export function getProjectQueue(): Bull.Queue<ProjectJobData> {
	if (!projectQueue) throw new Error("Project queue not initialized");
	return projectQueue;
}

export function getProjectFastify(): FastifyInstance {
	if (!fastifyInstance) throw new Error("Fastify not initialized");
	return fastifyInstance;
}

export async function removeQueuedProjectJobs(projectId: string): Promise<number> {
	if (!projectQueue) throw new Error("Project queue not initialized");

	const jobs = await projectQueue.getJobs(["waiting", "delayed", "paused"]);
	let removed = 0;

	for (const job of jobs) {
		if (job.data.projectId !== projectId) continue;
		await job.remove();
		removed += 1;
	}

	return removed;
}

export async function hasActiveProjectJob(projectId: string): Promise<boolean> {
	if (!projectQueue) throw new Error("Project queue not initialized");

	const jobs = await projectQueue.getJobs(["active"]);
	return jobs.some((job) => job.data.projectId === projectId);
}

export async function hasQueuedOrActiveProjectJob(
	projectId: string,
): Promise<boolean> {
	if (!projectQueue) throw new Error("Project queue not initialized");

	const jobs = await projectQueue.getJobs([
		"waiting",
		"delayed",
		"paused",
		"active",
	]);
	return jobs.some((job) => job.data.projectId === projectId);
}

export async function getProjectQueueState(projectId: string): Promise<{
	hasActiveJob: boolean;
	hasQueuedJob: boolean;
}> {
	if (!projectQueue) throw new Error("Project queue not initialized");

	const jobs = await projectQueue.getJobs([
		"waiting",
		"delayed",
		"paused",
		"active",
	]);
	let hasActiveJob = false;
	let hasQueuedJob = false;

	for (const job of jobs) {
		if (job.data.projectId !== projectId) continue;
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
