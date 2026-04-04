import fs from "node:fs/promises";
import path from "node:path";
import type { NarrationFitStatus } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/video/fakeMode";
import { generateNarrationAudio } from "../../ai/video/generateNarrationAudio";
import {
	getNarrationFitStatus,
	measureAudioDuration,
	rewriteNarrationToFit,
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
	let attempts = 0;
	let currentAudioBuffer: Buffer | null = null;
	let audioDurationSeconds = targetDuration;
	let narrationFitStatus: NarrationFitStatus = "ok";

	while (attempts < 3) {
		attempts += 1;
		currentAudioBuffer = await generateNarrationAudio(
			currentNarration,
			fastify.config.OPENAI_API_KEY,
		);
		audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
		narrationFitStatus = getNarrationFitStatus(
			audioDurationSeconds,
			targetDuration,
		);

		if (narrationFitStatus === "ok" || attempts === 3) break;

		const rewrittenNarration = await rewriteNarrationToFit({
			apiKey: fastify.config.OPENAI_API_KEY,
			currentDuration: audioDurationSeconds,
			narration: currentNarration,
			targetDuration,
		});

		if (!rewrittenNarration || rewrittenNarration === currentNarration) break;
		currentNarration = rewrittenNarration;
	}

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
		narrationFitAttempts: attempts,
		narrationFitStatus,
	};
}
