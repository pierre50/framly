import fs from "node:fs/promises";
import path from "node:path";
import type {
	NarrationFitStatus,
	VideoLanguage,
	VideoTone,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/video/fakeMode";
import {
	generateNarrationAudio,
	type AudioGenerationProvider,
} from "../../ai/video/generateNarrationAudio";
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

async function resolveFakeAudioPath() {
	const candidates = [
		path.resolve(process.cwd(), "apps/web/public/fake-narration.wav"),
		path.resolve(process.cwd(), "../web/public/fake-narration.wav"),
	];

	for (const candidate of candidates) {
		try {
			await fs.access(candidate);
			return candidate;
		} catch {
			// Try the next known workspace layout.
		}
	}

	throw new Error(
		`Fichier fake-narration.wav introuvable. Chemins testés: ${candidates.join(", ")}`,
	);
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

	return urlData.publicUrl;
}

export async function generateAndStoreNarrationAudio(
	fastify: FastifyInstance,
	_userId: string,
	storagePath: string,
	narration: string,
	targetDuration: 5 | 7 | 10,
	context?: {
		language: VideoLanguage;
		tone: VideoTone;
	},
): Promise<StoredNarrationAudio> {
	if (isFakeMode(fastify.config.FAKE_DATA)) {
		const fakeAudioPath = await resolveFakeAudioPath();
		const fakeAudioBuffer = await fs.readFile(fakeAudioPath);
		const audioUrl = await uploadAudioBuffer(
			fastify,
			storagePath,
			fakeAudioBuffer,
			"audio/wav",
		);

		return {
			audioDurationSeconds: targetDuration,
			audioUrl,
			narration,
			narrationFitAttempts: 1,
			narrationFitStatus: "ok",
		};
	}

	let currentNarration = narration;
	let currentAudioBuffer: Buffer | null = null;
	let audioDurationSeconds: number = targetDuration;
	let narrationFitStatus: NarrationFitStatus = "ok";

	// Première génération
	currentAudioBuffer = await generateNarrationAudio(
		currentNarration,
		fastify.config.AUDIO_PROVIDER === "fal"
			? fastify.config.FAL_KEY
			: fastify.config.OPENAI_API_KEY,
		context?.tone,
		fastify.config.AUDIO_PROVIDER as AudioGenerationProvider,
		context?.language ?? "fr",
		fastify.config.LOW_QUALITY === "true",
	);
	audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
	narrationFitStatus = getNarrationFitStatus(
		audioDurationSeconds,
		targetDuration,
	);

	if (!currentAudioBuffer) {
		throw new Error("Impossible de générer l'audio de narration");
	}

	const audioUrl = await uploadAudioBuffer(
		fastify,
		storagePath,
		currentAudioBuffer,
		"audio/mpeg",
	);

	return {
		audioDurationSeconds,
		audioUrl,
		narration: currentNarration,
		narrationFitAttempts: 1,
		narrationFitStatus,
	};
}
