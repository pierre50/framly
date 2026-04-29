import { randomUUID } from "node:crypto";
import type {
	NarrationFitStatus,
	ProjectLanguage,
	ProjectVoiceGender,
	SceneDurationOption,
	VideoTone,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/project/decompose/dev/fakeData";
import {
	type AudioGenerationProvider,
	FAL_TTS_MODEL,
	generateNarrationAudio,
	KOKORO_MODEL,
	PIPER_MODEL,
	XAI_TTS_MODEL,
} from "../../ai/project/generateNarrationAudio";
import { createProjectAiCall } from "./projectAiCallStore";
import {
	getNarrationFitStatus,
	measureAudioDuration,
} from "./narrationCalibration.service";

export interface StoredNarrationAudio {
	audioDurationSeconds: number;
	audioUrl: string;
	narration: string;
	narrationFitAttempts: number;
	narrationFitStatus: NarrationFitStatus;
}

async function uploadAudioBuffer(
	fastify: FastifyInstance,
	storagePath: string,
	buffer: Buffer,
	contentType: string,
): Promise<string> {
	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, buffer, {
			contentType,
			upsert: true,
		});

	if (error) throw error;

	const { data: urlData } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	// Keep the stable storage path but version the public URL so browsers do not
	// reuse stale byte ranges after an upserted preview MP3 changes length.
	return `${urlData.publicUrl}?v=${Date.now()}`;
}

function resolveAudioModel(
	provider: AudioGenerationProvider,
	lowQuality: boolean,
): string {
	switch (provider) {
		case "fal":
			return FAL_TTS_MODEL;
		case "kokoro":
			return KOKORO_MODEL;
		case "piper":
			return PIPER_MODEL;
		case "grok":
			return XAI_TTS_MODEL;
		default:
			return lowQuality ? "tts-1" : "tts-1-hd";
	}
}

function resolveAudioApiKey(
	fastify: FastifyInstance,
	provider: AudioGenerationProvider,
): string {
	switch (provider) {
		case "fal":
			return fastify.config.FAL_KEY;
		case "grok":
			return fastify.config.XAI_API_KEY;
		default:
			return fastify.config.OPENAI_API_KEY;
	}
}

async function logAudioAiCall(
	fastify: FastifyInstance,
	input: {
		projectId?: string | null;
		sceneId?: string | null;
		traceGroupId?: string;
		provider: AudioGenerationProvider;
		model: string;
		narration: string;
		targetDuration: SceneDurationOption;
		status: "success" | "error";
		startedAt: Date;
		errorMessage?: string | null;
		responsePayload?: Record<string, unknown> | null;
		metadata?: Record<string, unknown>;
	},
): Promise<void> {
	const finishedAt = new Date();
	try {
		await createProjectAiCall(fastify, {
			projectId: input.projectId ?? null,
			sceneId: input.sceneId ?? null,
			traceGroupId: input.traceGroupId ?? randomUUID(),
			step: "generate_audio",
			provider: input.provider,
			model: input.model,
			status: input.status,
			latencyMs: finishedAt.getTime() - input.startedAt.getTime(),
			startedAt: input.startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			userPrompt: input.narration,
			finalPrompt: input.narration,
			requestPayload: {
				model: input.model,
				provider: input.provider,
				input: input.narration,
				targetDuration: input.targetDuration,
			},
			responsePayload: input.responsePayload ?? null,
			errorMessage: input.errorMessage ?? null,
			metadata: input.metadata ?? {},
		});
	} catch (error) {
		fastify.log.warn({ error }, "Unable to persist AI audio call log");
	}
}

export async function generateAndStoreNarrationAudio(
	fastify: FastifyInstance,
	_userId: string,
	storagePath: string,
	narration: string,
	targetDuration: SceneDurationOption,
	context?: {
		language: ProjectLanguage;
		tone: VideoTone;
		voiceGender?: ProjectVoiceGender;
		lowQuality?: boolean;
		projectId?: string;
		sceneId?: string;
		traceGroupId?: string;
	},
): Promise<StoredNarrationAudio> {
	const provider = fastify.config.AUDIO_PROVIDER as AudioGenerationProvider;
	const actualProvider =
		isFakeMode(fastify.config.FAKE_DATA) || provider === "piper"
			? "piper"
			: provider;
	const lowQuality = context?.lowQuality ?? false;
	const model = resolveAudioModel(actualProvider, lowQuality);
	const startedAt = new Date();

	try {
		const currentAudioBuffer = await generateNarrationAudio(
			narration,
			resolveAudioApiKey(fastify, actualProvider),
			context?.tone,
			actualProvider,
			context?.language ?? "fr",
			context?.voiceGender ?? "male",
			lowQuality,
		);
		const audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
		const narrationFitStatus = getNarrationFitStatus(
			audioDurationSeconds,
			targetDuration,
		);
		const audioUrl = await uploadAudioBuffer(
			fastify,
			storagePath,
			currentAudioBuffer,
			"audio/mpeg",
		);

		await logAudioAiCall(fastify, {
			projectId: context?.projectId,
			sceneId: context?.sceneId,
			traceGroupId: context?.traceGroupId,
			provider: actualProvider,
			model,
			narration,
			targetDuration,
			status: "success",
			startedAt,
			responsePayload: {
				audioDurationSeconds,
				audioUrl,
				narrationFitStatus,
				bytes: currentAudioBuffer.byteLength,
			},
			metadata: {
				language: context?.language ?? "fr",
				tone: context?.tone ?? null,
				voiceGender: context?.voiceGender ?? "male",
				lowQuality,
				configuredProvider: provider,
			},
		});

		return {
			audioDurationSeconds,
			audioUrl,
			narration,
			narrationFitAttempts: 1,
			narrationFitStatus,
		};
	} catch (error) {
		await logAudioAiCall(fastify, {
			projectId: context?.projectId,
			sceneId: context?.sceneId,
			traceGroupId: context?.traceGroupId,
			provider: actualProvider,
			model,
			narration,
			targetDuration,
			status: "error",
			startedAt,
			errorMessage:
				error instanceof Error ? error.message : "Audio generation failed",
			metadata: {
				language: context?.language ?? "fr",
				tone: context?.tone ?? null,
				lowQuality,
				configuredProvider: provider,
			},
		});
		throw error;
	}
}
