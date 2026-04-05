import fs from "node:fs/promises";
import path from "node:path";
import type { NarrationFitStatus, VideoTone } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/video/fakeMode";
import { generateNarrationAudio } from "../../ai/video/generateNarrationAudio";
import {
	getNarrationFitStatus,
	measureAudioDuration,
	rewriteNarrationToFit,
} from "./narrationCalibration.service";

export interface StoredNarrationAudio {
	audioDurationSeconds: 5 | 7 | 10;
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
	// Contexte optionnel pour préserver le style si réécriture nécessaire
	context?: {
		originalPrompt?: string;
		videoStyle?: string;
		template?: string;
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
	let audioDurationSeconds = targetDuration;
	let narrationFitStatus: NarrationFitStatus = "ok";

	// Première génération
	currentAudioBuffer = await generateNarrationAudio(
		currentNarration,
		fastify.config.OPENAI_API_KEY,
		context?.tone,
	);
	audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
	narrationFitStatus = getNarrationFitStatus(
		audioDurationSeconds,
		targetDuration,
	);

	// Maximum 1 tentative de réécriture.
	// Réécrire plus d'une fois dégrade le style sans améliorer significativement la durée.
	// Si la première réécriture ne suffit pas, on garde ce qu'on a — une narration
	// légèrement hors durée vaut mieux qu'une narration neutre parfaitement calibrée.
	if (narrationFitStatus !== "ok") {
		const rewrittenNarration = await rewriteNarrationToFit({
			apiKey: fastify.config.OPENAI_API_KEY,
			currentDuration: audioDurationSeconds,
			narration: currentNarration,
			targetDuration,
			originalPrompt: context?.originalPrompt,
			videoStyle: context?.videoStyle,
		});

		if (rewrittenNarration !== currentNarration) {
			currentNarration = rewrittenNarration;
			currentAudioBuffer = await generateNarrationAudio(
				currentNarration,
				fastify.config.OPENAI_API_KEY,
				context?.template,
			);
			audioDurationSeconds = await measureAudioDuration(currentAudioBuffer);
			narrationFitStatus = getNarrationFitStatus(
				audioDurationSeconds,
				targetDuration,
			);
		}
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
		narrationFitAttempts: narrationFitStatus !== "ok" ? 2 : 1,
		narrationFitStatus,
	};
}
