import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";
import type { FastifyInstance } from "fastify";

// Point fluent-ffmpeg to the bundled binary
if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);

// ─── Download helper ──────────────────────────────────────────────────────────

async function downloadToTmp(url: string, dest: string): Promise<void> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
	const buffer = Buffer.from(await res.arrayBuffer());
	await fs.writeFile(dest, buffer);
}

// ─── FFmpeg concat ────────────────────────────────────────────────────────────

function concatClips(listFile: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(listFile)
			.inputOptions(["-f concat", "-safe 0"])
			.outputOptions(["-c copy"])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err) => reject(err))
			.run();
	});
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export async function assembleAndStore(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	clipUrls: string[],
): Promise<string> {
	const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `framly-${videoId}-`));

	try {
		// 1. Download each clip
		const clipPaths = await Promise.all(
			clipUrls.map(async (url, i) => {
				const dest = path.join(tmpDir, `scene_${i}.mp4`);
				await downloadToTmp(url, dest);
				return dest;
			}),
		);

		// 2. Build concat list file
		const listPath = path.join(tmpDir, "list.txt");
		const listContent = clipPaths
			.map((p) => `file '${p}'`)
			.join("\n");
		await fs.writeFile(listPath, listContent);

		// 3. Concat with FFmpeg
		const outputPath = path.join(tmpDir, "final.mp4");
		await concatClips(listPath, outputPath);

		// 4. Read output buffer
		const finalBuffer = await fs.readFile(outputPath);

		// 5. Upload to Supabase Storage
		const storagePath = `${userId}/${videoId}/final.mp4`;

		const { error: uploadError } = await fastify.supabase.storage
			.from("videos")
			.upload(storagePath, finalBuffer, {
				contentType: "video/mp4",
				upsert: true,
			});

		if (uploadError) throw uploadError;

		// 6. Get public URL
		const { data: urlData } = fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return urlData.publicUrl;
	} finally {
		// Cleanup temp files regardless of success/failure
		await fs.rm(tmpDir, { recursive: true, force: true });
	}
}
