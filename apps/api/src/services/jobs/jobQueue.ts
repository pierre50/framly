import type {
	ExtractedContent,
	Message,
	ProjectAnalysis,
	ProjectAnalysisType,
	StepId,
} from "@framly/shared";
import Bull from "bull";
import type { FastifyInstance } from "fastify";

export interface AnalyzeJobData {
	projectId: string;
	userId: string;
	type: ProjectAnalysisType;
	autoComparison: boolean;
	files: ExtractedContent[];
	history: string;
	zipCode?: string;
	chatContext?: { activeGroupId: string; currentStep: StepId };
	// Présent uniquement pour le flow bulk — analyse pré-créée à mettre à jour
	analysisId?: string;
}

export interface JobResult {
	jobId: string;
	status: string;
	progress: number;
	createdAt?: Date;
	completedAt?: Date;
	messages?: Message[];
	error?: string | null;
	result?: unknown;
}

let fastifyInstance: FastifyInstance;
let analyzeQueue: Bull.Queue<AnalyzeJobData>;

export function initializeQueue(fastify: FastifyInstance) {
	fastifyInstance = fastify;
	analyzeQueue = new Bull<AnalyzeJobData>(
		"project-analyze",
		fastify.config.REDIS_URL,
	);

	fastify.log.info("Queue initialized");
}

export async function enqueueAnalysis(data: AnalyzeJobData): Promise<string> {
	if (!analyzeQueue) throw new Error("Queue not initialized");

	const job = await analyzeQueue.add(data, {
		attempts: 2,
		backoff: { type: "exponential", delay: 2000 },
		removeOnComplete: false,
		removeOnFail: false,
	});

	return job.id.toString();
}

export async function enqueueComparison(data: {
	projectId: string;
	userId: string;
	zipCode?: string;
}): Promise<string> {
	if (!analyzeQueue) throw new Error("Queue not initialized");

	const job = await analyzeQueue.add(
		{
			...data,
			type: "comparison" as const,
			autoComparison: false,
			files: [],
			history: "",
		},
		{
			attempts: 2,
			backoff: { type: "exponential", delay: 2000 },
			removeOnComplete: false,
			removeOnFail: false,
		},
	);

	return job.id.toString();
}

export async function getJobStatus(jobId: string): Promise<JobResult> {
	const [jobResult, messagesResult] = await Promise.all([
		fastifyInstance.supabase
			.from("project_jobs")
			.select("*")
			.eq("job_id", jobId)
			.single(),
		fastifyInstance.supabase
			.from("project_messages")
			.select("*")
			.eq("job_id", jobId)
			.order("created_at", { ascending: true }),
	]);

	if (jobResult.error || !jobResult.data) {
		throw new Error(`Job ${jobId} not found`);
	}

	return {
		jobId,
		status: jobResult.data.status,
		progress: jobResult.data.progress,
		result: jobResult.data.result ?? null,
		messages: messagesResult.data || [],
		error: jobResult.data.error ?? null,
	};
}

export async function waitForJob(
	jobId: string,
	timeoutMs = 60000,
): Promise<ProjectAnalysis> {
	if (!analyzeQueue) throw new Error("Queue not initialized");

	const job = await analyzeQueue.getJob(jobId);
	if (!job) throw new Error(`Job ${jobId} not found`);

	return new Promise<ProjectAnalysis>((resolve, reject) => {
		const timeout = setTimeout(() => {
			reject(new Error(`Job ${jobId} timeout`));
		}, timeoutMs);

		const checkStatus = async () => {
			const state = await job.getState();

			if (state === "completed") {
				clearTimeout(timeout);
				resolve(job.returnvalue);
			} else if (state === "failed") {
				clearTimeout(timeout);
				reject(new Error(`Job ${jobId} failed: ${job.failedReason}`));
			} else {
				setTimeout(checkStatus, 500);
			}
		};

		checkStatus();
	});
}

export async function cleanupOldJobs(daysOld = 7) {
	if (!analyzeQueue) throw new Error("Queue not initialized");

	await fastifyInstance.supabase
		.from("project_jobs")
		.delete()
		.lt("updated_at", new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000))
		.not("updated_at", "is", null);
}

export function getQueue(): Bull.Queue<AnalyzeJobData> {
	if (!analyzeQueue) throw new Error("Queue not initialized");
	return analyzeQueue;
}

export function getFastify(): FastifyInstance {
	if (!fastifyInstance) throw new Error("Fastify not initialized");
	return fastifyInstance;
}
