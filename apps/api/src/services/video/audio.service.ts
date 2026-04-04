import type { FastifyInstance } from "fastify";
import { generateNarrationAudio } from "../../ai/video/generateNarrationAudio";

export async function generateAndStoreNarrationAudio(
	fastify: FastifyInstance,
	_userId: string,
	storagePath: string,
	narration: string,
): Promise<string> {
	if (fastify.config.FAKE_DATA === "true") {
		return `${fastify.config.FRONTEND_URL}/fake-narration.wav`;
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
