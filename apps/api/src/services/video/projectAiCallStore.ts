import type {
	ProjectAiCall,
	ProjectAiCallRequestKind,
	ProjectAiCallStatus,
	ProjectAiCallStep,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { mapToCamel } from "../../utils/mapping";

interface ProjectAiCallRecord {
	id: string;
	project_id: string | null;
	scene_id: string | null;
	trace_group_id: string;
	step: ProjectAiCallStep;
	request_kind: ProjectAiCallRequestKind | null;
	provider: string;
	model: string | null;
	status: ProjectAiCallStatus;
	input_tokens: number | null;
	output_tokens: number | null;
	total_tokens: number | null;
	cost_usd: number | null;
	latency_ms: number | null;
	started_at: string;
	finished_at: string | null;
	system_prompt: string | null;
	user_prompt: string | null;
	final_prompt: string | null;
	request_payload: Record<string, unknown>;
	response_payload: Record<string, unknown> | null;
	response_text: string | null;
	error_message: string | null;
	metadata: Record<string, unknown>;
	created_at: string;
	updated_at: string;
}

export interface CreateProjectAiCallInput {
	projectId?: string | null;
	sceneId?: string | null;
	traceGroupId: string;
	step: ProjectAiCallStep;
	requestKind?: ProjectAiCallRequestKind | null;
	provider: string;
	model?: string | null;
	status: ProjectAiCallStatus;
	inputTokens?: number | null;
	outputTokens?: number | null;
	totalTokens?: number | null;
	costUsd?: number | null;
	latencyMs?: number | null;
	startedAt: string;
	finishedAt?: string | null;
	systemPrompt?: string | null;
	userPrompt?: string | null;
	finalPrompt?: string | null;
	requestPayload?: Record<string, unknown>;
	responsePayload?: Record<string, unknown> | null;
	responseText?: string | null;
	errorMessage?: string | null;
	metadata?: Record<string, unknown>;
}

export async function createProjectAiCall(
	fastify: FastifyInstance,
	input: CreateProjectAiCallInput,
): Promise<void> {
	const now = new Date().toISOString();
	const { error } = await fastify.supabase.from("project_ai_calls").insert({
		project_id: input.projectId ?? null,
		scene_id: input.sceneId ?? null,
		trace_group_id: input.traceGroupId,
		step: input.step,
		request_kind: input.requestKind ?? null,
		provider: input.provider,
		model: input.model ?? null,
		status: input.status,
		input_tokens: input.inputTokens ?? null,
		output_tokens: input.outputTokens ?? null,
		total_tokens: input.totalTokens ?? null,
		cost_usd: input.costUsd ?? null,
		latency_ms: input.latencyMs ?? null,
		started_at: input.startedAt,
		finished_at: input.finishedAt ?? null,
		system_prompt: input.systemPrompt ?? null,
		user_prompt: input.userPrompt ?? null,
		final_prompt: input.finalPrompt ?? null,
		request_payload: input.requestPayload ?? {},
		response_payload: input.responsePayload ?? null,
		response_text: input.responseText ?? null,
		error_message: input.errorMessage ?? null,
		metadata: input.metadata ?? {},
		created_at: now,
		updated_at: now,
	});

	if (error) throw new Error(error.message);
}

export async function attachProjectAiCallsToProject(
	fastify: FastifyInstance,
	input: {
		projectId: string;
		traceGroupId: string;
	},
): Promise<void> {
	const { error } = await fastify.supabase
		.from("project_ai_calls")
		.update({
			project_id: input.projectId,
			updated_at: new Date().toISOString(),
		})
		.eq("trace_group_id", input.traceGroupId)
		.is("project_id", null);

	if (error) throw new Error(error.message);
}

export async function listProjectAiCalls(
	fastify: FastifyInstance,
	projectId: string,
): Promise<ProjectAiCall[]> {
	const { data, error } = await fastify.supabase
		.from("project_ai_calls")
		.select(
			"id, project_id, scene_id, trace_group_id, step, request_kind, provider, model, status, input_tokens, output_tokens, total_tokens, cost_usd, latency_ms, started_at, finished_at, system_prompt, user_prompt, final_prompt, request_payload, response_payload, response_text, error_message, metadata, created_at, updated_at",
		)
		.eq("project_id", projectId)
		.order("created_at", { ascending: false });

	if (error) throw new Error(error.message);
	return mapToCamel<ProjectAiCall[]>((data ?? []) as ProjectAiCallRecord[]);
}
