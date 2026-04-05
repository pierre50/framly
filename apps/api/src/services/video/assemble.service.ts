import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import ffmpegStatic from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";
import { isFakeMode } from "../../ai/video/fakeMode";

if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);

// ─── Download helper ──────────────────────────────────────────────────────────

async function downloadToTmp(url: string, dest: string): Promise<void> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
	await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

// ─── Normalize clip (fake mode only) ─────────────────────────────────────────

function normalizeClip(input: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(input)
			.outputOptions([
				"-c:v libx264",
				"-preset ultrafast",
				"-crf 28",
				"-vf scale=480:854,fps=24",
				"-an",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

// ─── Strip source audio ───────────────────────────────────────────────────────

function stripAudioTrack(input: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(input)
			.outputOptions(["-map 0:v:0", "-c:v copy", "-an", "-movflags +faststart"])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

// ─── Merge narration onto muted video clip ───────────────────────────────────
// -map : force la piste video du clip et la piste audio de narration
// -shortest : coupe quand le plus court des deux se termine
// → l'audio ne déborde jamais sur la scène suivante

function mergeAudioToClip(
	videoInput: string,
	audioInput: string,
	output: string,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(audioInput)
			.outputOptions([
				"-map 0:v:0",
				"-map 1:a:0",
				"-c:v copy",
				"-c:a aac",
				"-shortest",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

// ─── FFmpeg concat ────────────────────────────────────────────────────────────

function concatClips(listFile: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(listFile)
			.inputOptions(["-f concat", "-safe 0"])
			.outputOptions(["-c copy", "-movflags +faststart"])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

function attachBackgroundAudio(
	videoInput: string,
	ambienceInput: string,
	output: string,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(ambienceInput)
			.inputOptions(["-stream_loop -1"])
			.outputOptions([
				"-map 0:v:0",
				"-map 1:a:0",
				"-c:v copy",
				"-c:a aac",
				"-filter:a volume=1",
				"-shortest",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

function mixBackgroundAudio(
	videoInput: string,
	ambienceInput: string,
	output: string,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(ambienceInput)
			.inputOptions(["-stream_loop -1"])
			.complexFilter([
				"[0:a]volume=1[voice]",
				"[1:a]volume=0.22[bg]",
				"[voice][bg]amix=inputs=2:duration=first:dropout_transition=2:weights=1 1:normalize=0[mix]",
			])
			.outputOptions([
				"-map 0:v:0",
				"-map [mix]",
				"-c:v copy",
				"-c:a aac",
				"-shortest",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export interface AssembleScene {
	videoUrl: string;
	audioUrl: string | null;
	order: number;
}

export async function assembleAndStore(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	scenes: AssembleScene[],
	ambienceUrl: string | null = null,
): Promise<string> {
	const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `framly-${videoId}-`));
	const fakeMode = isFakeMode(fastify.config.FAKE_DATA);

	try {
		// 1. Download video clips (parallel)
		const rawClipPaths = await Promise.all(
			scenes.map(async (scene, i) => {
				const dest = path.join(tmpDir, `raw_${i}.mp4`);
				fastify.log.info(`⬇️  Downloading clip ${i}...`);
				const start = Date.now();
				await downloadToTmp(scene.videoUrl, dest);
				fastify.log.info(`✅ Clip ${i} downloaded in ${Date.now() - start}ms`);
				return dest;
			}),
		);

		// 2. Normalize clips in fake mode
		const normalizedClipPaths = fakeMode
			? await Promise.all(
					rawClipPaths.map(async (p, i) => {
						const normalized = path.join(tmpDir, `norm_${i}.mp4`);
						fastify.log.info(`🔧 Normalizing clip ${i}...`);
						const start = Date.now();
						await normalizeClip(p, normalized);
						fastify.log.info(
							`✅ Clip ${i} normalized in ${Date.now() - start}ms`,
						);
						return normalized;
					}),
				)
			: rawClipPaths;

		// 3. Strip source audio from every clip so only narration remains later
		const mutedClipPaths = await Promise.all(
			normalizedClipPaths.map(async (clipPath, i) => {
				const mutedPath = path.join(tmpDir, `muted_${i}.mp4`);
				fastify.log.info(`🔇 Removing source audio from clip ${i}...`);
				const start = Date.now();
				await stripAudioTrack(clipPath, mutedPath);
				fastify.log.info(
					`✅ Source audio removed from clip ${i} in ${Date.now() - start}ms`,
				);
				return mutedPath;
			}),
		);

		// 4. Download narration files + merge narration onto each muted clip
		const finalClipPaths = await Promise.all(
			scenes.map(async (scene, i) => {
				const videoPath = mutedClipPaths[i] as string;

				if (!scene.audioUrl) return videoPath;

				const audioPath = path.join(tmpDir, `audio_${i}.mp3`);
				const mergedPath = path.join(tmpDir, `scene_${i}.mp4`);

				fastify.log.info(`⬇️  Downloading audio ${i}...`);
				await downloadToTmp(scene.audioUrl, audioPath);

				fastify.log.info(`🔀 Merging audio onto clip ${i}...`);
				const start = Date.now();
				await mergeAudioToClip(videoPath, audioPath, mergedPath);
				fastify.log.info(`✅ Clip ${i} merged in ${Date.now() - start}ms`);

				return mergedPath;
			}),
		);

		// 5. Build concat list file
		const listPath = path.join(tmpDir, "list.txt");
		await fs.writeFile(
			listPath,
			finalClipPaths.map((p) => `file '${p}'`).join("\n"),
		);

		// 6. Concat
		const outputPath = path.join(tmpDir, "final.mp4");
		fastify.log.info("🎬 Starting FFmpeg concat...");
		const ffmpegStart = Date.now();
		await concatClips(listPath, outputPath);
		fastify.log.info(`✅ FFmpeg concat done in ${Date.now() - ffmpegStart}ms`);

		const hasNarration = scenes.some((scene) => !!scene.audioUrl);
		const finalOutputPath =
			ambienceUrl && scenes.length > 0
				? path.join(tmpDir, "final_with_ambience.mp4")
				: outputPath;

		if (ambienceUrl) {
			const ambiencePath = path.join(tmpDir, "ambience.mp3");
			fastify.log.info("⬇️  Downloading ambience track...");
			await downloadToTmp(ambienceUrl, ambiencePath);

			fastify.log.info("🎵 Mixing ambience onto final video...");
			const mixStart = Date.now();
			if (hasNarration) {
				await mixBackgroundAudio(outputPath, ambiencePath, finalOutputPath);
			} else {
				await attachBackgroundAudio(outputPath, ambiencePath, finalOutputPath);
			}
			fastify.log.info(`✅ Ambience mixed in ${Date.now() - mixStart}ms`);
		}

		// 7. Upload via stream — pas de readFile, RAM quasi nulle
		const storagePath = `${userId}/${videoId}/final.mp4`;

		const { error: uploadError } = await fastify.supabase.storage
			.from("videos")
			.upload(storagePath, createReadStream(finalOutputPath), {
				contentType: "video/mp4",
				upsert: true,
				duplex: "half",
			});

		if (uploadError) throw uploadError;

		// 8. Get public URL
		const { data: urlData } = fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return urlData.publicUrl;
	} finally {
		await fs.rm(tmpDir, { recursive: true, force: true });
	}
}
