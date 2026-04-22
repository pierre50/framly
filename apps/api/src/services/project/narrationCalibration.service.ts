import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { NarrationFitStatus, SceneDurationOption } from "@framly/shared";
import { execa } from "execa";
import ffmpegStatic from "ffmpeg-static";

export function getNarrationFitStatus(
	audioDurationSeconds: number,
	targetDuration: SceneDurationOption,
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
