import type { FastifyInstance } from "fastify";

export type PersistedVideoJobPhase = "audio" | "images" | "videos" | "assemble";
export type PersistedVideoJobStatus =
	| "pending"
	| "processing"
	| "done"
	| "error"
	| "cancelled";

interface VideoJobRecord {
	bullmq_job_id: string | null;
	created_at: string;
	finished_at: string | null;
	id: string;
	last_heartbeat_at: string | null;
	meta: Record<string, unknown> | null;
	phase: PersistedVideoJobPhase | null;
	provider: string | null;
	started_at: string | null;
	status: PersistedVideoJobStatus;
	type: string;
	updated_at: string | null;
	project_id: string;
}

function mapPhaseToType(phase: PersistedVideoJobPhase): string {
	switch (phase) {
		case "audio":
			return "generate_tts";
		case "images":
			return "generate_image";
		case "videos":
			return "animate";
		case "assemble":
			return "assemble";
	}
}

export async function createQueuedVideoJob(
	fastify: FastifyInstance,
	input: {
		bullJobId: string;
		meta?: Record<string, unknown>;
		phase: PersistedVideoJobPhase;
		provider?: string | null;
		videoId: string;
	},
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase.from("project_jobs").insert({
		project_id: input.videoId,
		type: mapPhaseToType(input.phase),
		phase: input.phase,
		status: "pending",
		bullmq_job_id: input.bullJobId,
		provider: input.provider ?? null,
		meta: input.meta ?? {},
		created_at: now,
		updated_at: now,
	});

	if (error) throw new Error(error.message);
}

export async function markVideoJobProcessing(
	fastify: FastifyInstance,
	bullJobId: string,
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase
		.from("project_jobs")
		.update({
			status: "processing",
			started_at: now,
			last_heartbeat_at: now,
			processed_at: now,
			updated_at: now,
		})
		.eq("bullmq_job_id", bullJobId)
		.in("status", ["pending", "processing"]);

	if (error) throw new Error(error.message);
}

export async function heartbeatVideoJob(
	fastify: FastifyInstance,
	bullJobId: string,
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase
		.from("project_jobs")
		.update({
			last_heartbeat_at: now,
			updated_at: now,
		})
		.eq("bullmq_job_id", bullJobId)
		.eq("status", "processing");

	if (error) throw new Error(error.message);
}

export async function finalizeVideoJob(
	fastify: FastifyInstance,
	input: {
		bullJobId: string;
		errorMessage?: string | null;
		status: Exclude<PersistedVideoJobStatus, "pending" | "processing">;
	},
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase
		.from("project_jobs")
		.update({
			status: input.status,
			error: input.errorMessage ?? null,
			finished_at: now,
			last_heartbeat_at: now,
			updated_at: now,
			processed_at: now,
		})
		.eq("bullmq_job_id", input.bullJobId)
		.in("status", ["pending", "processing"]);

	if (error) throw new Error(error.message);
}

export async function cancelOpenVideoJobs(
	fastify: FastifyInstance,
	videoId: string,
	phase?: PersistedVideoJobPhase,
): Promise<void> {
	const now = new Date().toISOString();
	let query = fastify.supabase
		.from("project_jobs")
		.update({
			status: "cancelled",
			error: "Generation cancelled by user",
			finished_at: now,
			updated_at: now,
			last_heartbeat_at: now,
		})
		.eq("project_id", videoId)
		.in("status", ["pending", "processing"]);

	if (phase) {
		query = query.eq("phase", phase);
	}

	const { error } = await query;
	if (error) throw new Error(error.message);
}

export async function failOpenVideoJobs(
	fastify: FastifyInstance,
	videoId: string,
	errorMessage: string,
	phase?: PersistedVideoJobPhase,
): Promise<void> {
	const now = new Date().toISOString();
	let query = fastify.supabase
		.from("project_jobs")
		.update({
			status: "error",
			error: errorMessage,
			finished_at: now,
			updated_at: now,
			last_heartbeat_at: now,
		})
		.eq("project_id", videoId)
		.in("status", ["pending", "processing"]);

	if (phase) {
		query = query.eq("phase", phase);
	}

	const { error } = await query;
	if (error) throw new Error(error.message);
}

export async function listOpenVideoJobs(
	fastify: FastifyInstance,
	videoId: string,
): Promise<VideoJobRecord[]> {
	const { data, error } = await fastify.supabase
		.from("project_jobs")
		.select(
			"id, project_id, type, phase, status, bullmq_job_id, provider, meta, created_at, updated_at, started_at, finished_at, last_heartbeat_at",
		)
		.eq("project_id", videoId)
		.in("status", ["pending", "processing"])
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return (data ?? []) as VideoJobRecord[];
}
