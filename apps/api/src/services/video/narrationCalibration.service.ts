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
}

export function getNarrationFitStatus(
	audioDurationSeconds: number,
	targetDuration: 5 | 7 | 10,
): NarrationFitStatus {
	const tolerance = targetDuration === 10 ? 1.0 : 0.75;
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
}: RewriteNarrationParams): Promise<string> {
	const openai = new OpenAI({ apiKey });

	const response = await openai.chat.completions.create({
		model: "gpt-4o-mini",
		temperature: 0.4,
		messages: [
			{
				role: "system",
				content:
					"You rewrite short-form spoken narration for vertical social video. Keep the same language, meaning, tone, and hook. Output only the rewritten narration with no quotes or markdown.",
			},
			{
				role: "user",
				content: `Target spoken duration: about ${targetDuration} seconds.
Current measured duration: ${currentDuration.toFixed(2)} seconds.

If the narration is too long, compress it aggressively while keeping the core message.
If it is too short, expand it slightly without adding filler.
Keep it natural to say out loud for TikTok, Reels, and Shorts.
Prefer short spoken phrases and simple rhythm.

Narration:
${narration}`,
			},
		],
	});

	return response.choices[0]?.message?.content?.trim() || narration;
}
