import type { VideoTone } from "@framly/shared";
import OpenAI from "openai";
import type { SpeechCreateParams } from "openai/resources/audio/speech";

const TONE_VOICE: Record<VideoTone, SpeechCreateParams["voice"]> = {
	humor: "alloy",
	serious: "onyx",
	dramatic: "onyx",
};

const TONE_SPEED: Record<VideoTone, number> = {
	humor: 1.15,
	serious: 1.0,
	dramatic: 0.9,
};

const DEFAULT_VOICE: SpeechCreateParams["voice"] = "nova";

/**
 * Génère l'audio de narration d'une scène via OpenAI TTS.
 * Retourne un Buffer MP3 prêt à être uploadé.
 *
 * La voix est choisie selon le template vidéo pour cohérence audio/visuel.
 * Le speed à 1.15 + les pauses dans le texte (insérées par l'appelant)
 * créent le rythme staccato caractéristique des voix off TikTok/Reels.
 */
export async function generateNarrationAudio(
	narration: string,
	apiKey: string,
	tone?: VideoTone,
): Promise<Buffer> {
	const openai = new OpenAI({ apiKey });

	const voice = (tone && TONE_VOICE[tone]) ?? DEFAULT_VOICE;
	const speed = tone ? TONE_SPEED[tone] : 1.1;

	const formatted = formatForTTS(narration);

	const response = await openai.audio.speech.create({
		model: "tts-1-hd",
		voice,
		input: formatted,
		response_format: "mp3",
		speed,
	});

	return Buffer.from(await response.arrayBuffer());
}

/**
 * Formate la narration pour que le TTS respecte le rythme staccato
 * des voix off virales. Les pauses font le travail rythmique —
 * pas la vitesse seule.
 */
function formatForTTS(narration: string): string {
	return (
		narration
			// Pause après chaque phrase
			.replace(/\.\s+/g, ".\n")
			// Pause après les hooks caractéristiques du format "what if"
			.replace(/(Résultat|Spoiler|Bilan|Verdict|Conclusion)\s*[?:]/gi, "$1 ?\n")
			// Pause après les points d'exclamation en milieu de narration
			.replace(/!\s+/g, "!\n")
			.trim()
	);
}
