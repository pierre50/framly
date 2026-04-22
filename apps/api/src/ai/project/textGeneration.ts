import Anthropic from "@anthropic-ai/sdk";
import { fal } from "@fal-ai/client";
import type { ProjectAiCallRequestKind } from "@framly/shared";
import OpenAI from "openai";

export type TextGenerationProvider = "fal" | "openai" | "anthropic";

export interface TextGenerationLogEntry {
	traceGroupId: string;
	step: "decompose";
	requestKind: ProjectAiCallRequestKind;
	provider: TextGenerationProvider;
	model: string | null;
	status: "success" | "error";
	inputTokens: number | null;
	outputTokens: number | null;
	totalTokens: number | null;
	latencyMs: number;
	startedAt: string;
	finishedAt: string;
	systemPrompt: string;
	userPrompt: string;
	finalPrompt: string;
	requestPayload: Record<string, unknown>;
	responsePayload: Record<string, unknown> | null;
	responseText: string | null;
	errorMessage: string | null;
	metadata: Record<string, unknown>;
}

interface FalAnyLLMResponse {
	output?: string;
	text?: string;
	response?: string;
}

const FAL_TEXT_MODEL = "anthropic/claude-3.5-sonnet";
const OPENAI_DECOMPOSE_MODEL =
	process.env.OPENAI_DECOMPOSE_MODEL?.trim() || "gpt-4.1";
const OPENAI_DECOMPOSE_MODEL_LOW_QUALITY =
	process.env.OPENAI_DECOMPOSE_MODEL_LOW_QUALITY?.trim() ||
	OPENAI_DECOMPOSE_MODEL;
const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_MODEL_LOW_QUALITY = "claude-haiku-4-5-20251001";

export async function generateJsonText(params: {
	systemPrompt: string;
	userPrompt: string;
	provider: TextGenerationProvider;
	traceGroupId: string;
	requestKind: ProjectAiCallRequestKind;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	temperature: number;
	lowQuality?: boolean;
	onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}): Promise<string | null> {
	const {
		systemPrompt,
		userPrompt,
		provider,
		traceGroupId,
		requestKind,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		temperature,
		lowQuality = false,
		onLog,
	} = params;
	const finalPrompt = `${systemPrompt}\n\nUSER REQUEST:\n${userPrompt}`;

	async function emitLog(entry: TextGenerationLogEntry) {
		if (!onLog) return;
		try {
			await onLog(entry);
		} catch {
			// Logging should not break generation.
		}
	}

	if (provider === "fal") {
		if (!falApiKey) {
			throw new Error("FAL_KEY manquante pour la décomposition des scènes");
		}

		fal.config({ credentials: falApiKey });
		const startedAt = new Date();
		try {
			const result = await fal.subscribe("fal-ai/any-llm", {
				input: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
			});
			const finishedAt = new Date();
			const output = result.data as FalAnyLLMResponse;
			const responseText =
				output.output ?? output.text ?? output.response ?? null;
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model: FAL_TEXT_MODEL,
				status: "success",
				inputTokens: null,
				outputTokens: null,
				totalTokens: null,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
				responsePayload:
					result.data && typeof result.data === "object"
						? (result.data as Record<string, unknown>)
						: null,
				responseText,
				errorMessage: null,
				metadata: {
					responseSource: responseText ? "fal-any-llm" : "empty",
				},
			});
			return responseText;
		} catch (error) {
			const finishedAt = new Date();
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model: FAL_TEXT_MODEL,
				status: "error",
				inputTokens: null,
				outputTokens: null,
				totalTokens: null,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
				responsePayload: null,
				responseText: null,
				errorMessage: error instanceof Error ? error.message : "Unknown error",
				metadata: {},
			});
			throw error;
		}
	}

	if (provider === "anthropic") {
		if (!anthropicApiKey) {
			throw new Error(
				"ANTHROPIC_API_KEY manquante pour la décomposition des scènes",
			);
		}

		const anthropic = new Anthropic({ apiKey: anthropicApiKey });
		const model = lowQuality ? ANTHROPIC_MODEL_LOW_QUALITY : ANTHROPIC_MODEL;
		const startedAt = new Date();
		try {
			const response = await anthropic.messages.create({
				model,
				max_tokens: 8192,
				temperature,
				system: [
					{
						type: "text",
						text: systemPrompt,
						cache_control: { type: "ephemeral" },
					},
				],
				messages: [{ role: "user", content: userPrompt }],
			});
			const finishedAt = new Date();
			const responseText =
				response.content[0]?.type === "text"
					? response.content[0].text
					: null;
			const usage = response.usage as typeof response.usage & {
				cache_creation_input_tokens?: number;
				cache_read_input_tokens?: number;
			};
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model,
				status: "success",
				inputTokens: usage.input_tokens,
				outputTokens: usage.output_tokens,
				totalTokens: usage.input_tokens + usage.output_tokens,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: { model, temperature, systemPromptLength: systemPrompt.length },
				responsePayload: {
					id: response.id,
					model: response.model,
					stopReason: response.stop_reason,
					usage: {
						inputTokens: usage.input_tokens,
						outputTokens: usage.output_tokens,
						cacheCreationTokens: usage.cache_creation_input_tokens ?? 0,
						cacheReadTokens: usage.cache_read_input_tokens ?? 0,
					},
				},
				responseText,
				errorMessage: null,
				metadata: {
					cacheCreationTokens: usage.cache_creation_input_tokens ?? 0,
					cacheReadTokens: usage.cache_read_input_tokens ?? 0,
				},
			});
			return responseText;
		} catch (error) {
			const finishedAt = new Date();
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model,
				status: "error",
				inputTokens: null,
				outputTokens: null,
				totalTokens: null,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: { model, temperature },
				responsePayload: null,
				responseText: null,
				errorMessage: error instanceof Error ? error.message : "Unknown error",
				metadata: {},
			});
			throw error;
		}
	}

	if (!openaiApiKey) {
		throw new Error(
			"OPENAI_API_KEY manquante pour la décomposition des scènes",
		);
	}

	const openai = new OpenAI({ apiKey: openaiApiKey });
	const model = lowQuality
		? OPENAI_DECOMPOSE_MODEL_LOW_QUALITY
		: OPENAI_DECOMPOSE_MODEL;
	const startedAt = new Date();
	try {
		const response = await openai.chat.completions.create({
			model,
			temperature,
			response_format: { type: "json_object" },
			messages: [
				{ role: "system", content: systemPrompt },
				{ role: "user", content: userPrompt },
			],
		});
		const finishedAt = new Date();
		const responseText = response.choices[0]?.message?.content ?? null;
		await emitLog({
			traceGroupId,
			step: "decompose",
			requestKind,
			provider,
			model,
			status: "success",
			inputTokens: response.usage?.prompt_tokens ?? null,
			outputTokens: response.usage?.completion_tokens ?? null,
			totalTokens: response.usage?.total_tokens ?? null,
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt,
			requestPayload: {
				model,
				temperature,
				response_format: { type: "json_object" },
				messages: [
					{ role: "system", content: systemPrompt },
					{ role: "user", content: userPrompt },
				],
			},
			responsePayload: {
				id: response.id,
				model: response.model,
				usage: response.usage ?? null,
				finishReason: response.choices[0]?.finish_reason ?? null,
			},
			responseText,
			errorMessage: null,
			metadata: {},
		});
		return responseText;
	} catch (error) {
		const finishedAt = new Date();
		await emitLog({
			traceGroupId,
			step: "decompose",
			requestKind,
			provider,
			model,
			status: "error",
			inputTokens: null,
			outputTokens: null,
			totalTokens: null,
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt,
			requestPayload: {
				model,
				temperature,
				response_format: { type: "json_object" },
				messages: [
					{ role: "system", content: systemPrompt },
					{ role: "user", content: userPrompt },
				],
			},
			responsePayload: null,
			responseText: null,
			errorMessage: error instanceof Error ? error.message : "Unknown error",
			metadata: {},
		});
		throw error;
	}
}
