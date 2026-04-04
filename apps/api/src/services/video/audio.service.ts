import fs from "node:fs/promises";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { isFakeMode } from "../../ai/video/fakeMode";
import { generateNarrationAudio } from "../../ai/video/generateNarrationAudio";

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

export async function generateAndStoreNarrationAudio(
	fastify: FastifyInstance,
	_userId: string,
	storagePath: string,
	narration: string,
): Promise<string> {
	if (isFakeMode(fastify.config.FAKE_DATA)) {
		const fakeAudioPath = await resolveFakeAudioPath();
		const fakeAudioBuffer = await fs.readFile(fakeAudioPath);

		const { error } = await fastify.supabase.storage
			.from("videos")
			.upload(storagePath, fakeAudioBuffer, {
				contentType: "audio/wav",
				upsert: true,
			});

		if (error) throw error;

		const { data: urlData } = fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return urlData.publicUrl;
	}

	const audioBuffer = await generateNarrationAudio(
		narration,
		fastify.config.OPENAI_API_KEY,
	);

	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, audioBuffer, {
			contentType: "audio/mpeg",
			upsert: true,
		});

	if (error) throw error;

	const { data: urlData } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	return urlData.publicUrl;
}
