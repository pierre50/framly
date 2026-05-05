import type { FastifyInstance } from "fastify";

export type PersistedProjectJobPhase =
	| "audio"
	| "images"
	| "videos"
	| "assemble"
	| "storyboard"
	| "decompose";
export type PersistedProjectJobStatus =
	| "pending"
	| "processing"
	| "done"
	| "error"
	| "cancelled";

interface ProjectJobRecord {
	bullmq_job_id: string | null;
	created_at: string;
	finished_at: string | null;
	id: string;
	last_heartbeat_at: string | null;
	meta: Record<string, unknown> | null;
	phase: PersistedProjectJobPhase | null;
	provider: string | null;
	started_at: string | null;
	status: PersistedProjectJobStatus;
	type: string;
	updated_at: string | null;
	project_id: string;
}

function mapPhaseToType(phase: PersistedProjectJobPhase): string {
	switch (phase) {
		case "audio":
			return "generate_tts";
		case "images":
			return "generate_image";
		case "videos":
			return "animate";
		case "assemble":
			return "assemble";
		case "storyboard":
			return "generate_storyboard";
		case "decompose":
			return "decompose";
	}
}

export async function createQueuedProjectJob(
	fastify: FastifyInstance,
	input: {
		bullJobId: string;
		meta?: Record<string, unknown>;
		phase: PersistedProjectJobPhase;
		provider?: string | null;
		projectId: string;
	},
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase.from("project_jobs").insert({
		project_id: input.projectId,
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

export async function markProjectJobProcessing(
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

export async function heartbeatProjectJob(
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

export async function finalizeProjectJob(
	fastify: FastifyInstance,
	input: {
		bullJobId: string;
		errorMessage?: string | null;
		status: Exclude<PersistedProjectJobStatus, "pending" | "processing">;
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

export async function cancelOpenProjectJobs(
	fastify: FastifyInstance,
	projectId: string,
	phase?: PersistedProjectJobPhase,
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
		.eq("project_id", projectId)
		.in("status", ["pending", "processing"]);

	if (phase) {
		query = query.eq("phase", phase);
	}

	const { error } = await query;
	if (error) throw new Error(error.message);
}

export async function failOpenProjectJobs(
	fastify: FastifyInstance,
	projectId: string,
	errorMessage: string,
	phase?: PersistedProjectJobPhase,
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
		.eq("project_id", projectId)
		.in("status", ["pending", "processing"]);

	if (phase) {
		query = query.eq("phase", phase);
	}

	const { error } = await query;
	if (error) throw new Error(error.message);
}

export async function listOpenProjectJobs(
	fastify: FastifyInstance,
	projectId: string,
): Promise<ProjectJobRecord[]> {
	const { data, error } = await fastify.supabase
		.from("project_jobs")
		.select(
			"id, project_id, type, phase, status, bullmq_job_id, provider, meta, created_at, updated_at, started_at, finished_at, last_heartbeat_at",
		)
		.eq("project_id", projectId)
		.in("status", ["pending", "processing"])
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return (data ?? []) as ProjectJobRecord[];
}
