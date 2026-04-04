import OpenAI from "openai";

/**
 * Génère l'audio de narration d'une scène via OpenAI TTS.
 * Retourne un Buffer MP3 prêt à être uploadé.
 */
export async function generateNarrationAudio(
	narration: string,
	apiKey: string,
): Promise<Buffer> {
	const openai = new OpenAI({ apiKey });

	const response = await openai.audio.speech.create({
		model: "tts-1",
		voice: "onyx",
		input: narration,
		response_format: "mp3",
	});

	return Buffer.from(await response.arrayBuffer());
}
