import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { NarrationFitStatus } from "@framly/shared";
import { execa } from "execa";
import ffmpegStatic from "ffmpeg-static";
import OpenAI from "openai";

interface RewriteNarrationParams {
	apiKey: string;
	currentDuration: number;
	narration: string;
	targetDuration: 5 | 7 | 10;
	// Contexte passé pour préserver le style lors de la réécriture
	originalPrompt?: string;
	videoStyle?: string;
}

export function getNarrationFitStatus(
	audioDurationSeconds: number,
	targetDuration: 5 | 7 | 10,
): NarrationFitStatus {
	// Tolérance augmentée : le TTS varie naturellement de ~1s selon les mots.
	// Une narration à 8.5s pour une cible de 7s n'est pas un problème réel.
	// On ne déclenche la réécriture que si c'est vraiment hors cible.
	const tolerance = targetDuration === 5 ? 1.5 : 2.0;
	const delta = audioDurationSeconds - targetDuration;

	if (Math.abs(delta) <= tolerance) return "ok";
	return delta > 0 ? "too_long" : "too_short";
}

export async function measureAudioDuration(buffer: Buffer): Promise<number> {
	if (!ffmpegStatic) {
		throw new Error("FFmpeg binaire introuvable pour mesurer la durée audio");
	}

	const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "framly-audio-"));
	const inputPath = path.join(tmpDir, "narration.mp3");

	try {
		await fs.writeFile(inputPath, buffer);
		const result = await execa(ffmpegStatic, ["-i", inputPath], {
			reject: false,
		});
		const output = `${result.stdout}\n${result.stderr}`;
		const match = output.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);

		if (!match) {
			throw new Error("Impossible de mesurer la durée audio");
		}

		const hours = Number(match[1]);
		const minutes = Number(match[2]);
		const seconds = Number(match[3]);
		return hours * 3600 + minutes * 60 + seconds;
	} finally {
		await fs.rm(tmpDir, { recursive: true, force: true });
	}
}

export async function rewriteNarrationToFit({
	apiKey,
	currentDuration,
	narration,
	targetDuration,
	originalPrompt,
	videoStyle,
}: RewriteNarrationParams): Promise<string> {
	// Ne pas réécrire si le delta est inférieur à 1.5s — c'est du bruit TTS,
	// pas un vrai problème. Réécrire pour 1s de delta détruit plus qu'il ne corrige.
	const delta = Math.abs(currentDuration - targetDuration);
	if (delta < 1.5) return narration;

	const openai = new OpenAI({ apiKey });

	const contextBlock = originalPrompt
		? `\nVIDEO CONTEXT: "${originalPrompt}"\nSTYLE: ${videoStyle ?? "TikTok vertical short-form, absurdist humor"}`
		: "";

	const response = await openai.chat.completions.create({
		// Même modèle que la décomposition — ne pas dégrader avec mini ici.
		// C'est exactement là où la qualité stylistique doit être préservée.
		model: "gpt-4o",
		temperature: 0.9,
		messages: [
			{
				role: "system",
				content: `You rewrite short spoken narrations for viral TikTok/Reels videos.
Your goal is to match the target duration while PRESERVING the tone, humor, and punchline structure exactly.
${contextBlock}

CRITICAL RULES:
- Keep the same joke, the same punchline, the same rhythm — just adjust the word count
- If too long: cut filler words, compress clauses, never cut the punchline
- If too short: add a beat BEFORE the punchline (setup), never pad with empty phrases
- Never neutralize the humor to make it fit — a slightly off-duration funny line beats an on-duration bland one
- Output ONLY the rewritten narration, no quotes, no explanation`,
			},
			{
				role: "user",
				content: `Target duration: ${targetDuration} seconds.
Current duration: ${currentDuration.toFixed(1)} seconds (${currentDuration > targetDuration ? "too long by" : "too short by"} ${delta.toFixed(1)}s).

Narration to rewrite:
${narration}`,
			},
		],
	});

	const rewritten = response.choices[0]?.message?.content?.trim();

	// Garder l'original si la réécriture est vide ou identique
	if (!rewritten || rewritten === narration) return narration;

	return rewritten;
}
