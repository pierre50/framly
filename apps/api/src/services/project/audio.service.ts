import type {
	NarrationFitStatus,
	ProjectLanguage,
	VideoTone,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/project/decompose/fakeData";
import {
	type AudioGenerationProvider,
	generateNarrationAudio,
} from "../../ai/project/generateNarrationAudio";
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

export async function generateAndStoreNarrationAudio(
	fastify: FastifyInstance,
	_userId: string,
	storagePath: string,
	narration: string,
	targetDuration: 3 | 5 | 7 | 10,
	context?: {
		language: ProjectLanguage;
		tone: VideoTone;
	},
): Promise<StoredNarrationAudio> {
	const provider = fastify.config.AUDIO_PROVIDER as AudioGenerationProvider;

	if (isFakeMode(fastify.config.FAKE_DATA) || provider === "piper") {
		const audioBuffer = await generateNarrationAudio(
			narration,
			"",
			context?.tone,
			"piper",
			context?.language ?? "fr",
		);
		const audioDurationSeconds = await measureAudioDuration(audioBuffer);
		const narrationFitStatus = getNarrationFitStatus(
			audioDurationSeconds,
			targetDuration,
		);
		const audioUrl = await uploadAudioBuffer(
			fastify,
			storagePath,
			audioBuffer,
			"audio/mpeg",
		);

		return {
			audioDurationSeconds,
			audioUrl,
			narration,
			narrationFitAttempts: 1,
			narrationFitStatus,
		};
	}

	const currentAudioBuffer = await generateNarrationAudio(
		narration,
		provider === "fal" ? fastify.config.FAL_KEY : fastify.config.OPENAI_API_KEY,
		context?.tone,
		provider,
		context?.language ?? "fr",
		fastify.config.LOW_QUALITY === "true",
	);
	const audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
	const narrationFitStatus = getNarrationFitStatus(audioDurationSeconds, targetDuration);
	const audioUrl = await uploadAudioBuffer(
		fastify,
		storagePath,
		currentAudioBuffer,
		"audio/mpeg",
	);

	return {
		audioDurationSeconds,
		audioUrl,
		narration,
		narrationFitAttempts: 1,
		narrationFitStatus,
	};
}
