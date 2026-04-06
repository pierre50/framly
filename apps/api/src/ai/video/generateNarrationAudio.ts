import { fal } from "@fal-ai/client";
import type { VideoLanguage, VideoTone } from "@framly/shared";
import OpenAI from "openai";
import type { SpeechCreateParams } from "openai/resources/audio/speech";

export type AudioGenerationProvider = "fal" | "openai";

const FAL_TTS_MODEL = "fal-ai/minimax/speech-2.8-hd";

interface FalAudioFile {
	url?: string;
	content_type?: string;
}

interface FalTTSResponse {
	audio?: FalAudioFile;
}

type FalLanguageBoost =
	| "French"
	| "English"
	| "Spanish"
	| "German"
	| "Italian"
	| "Portuguese"
	| "auto";

interface FalVoiceProfile {
	speed: number;
	voicePitch: number;
	modifyPitch: number;
	modifyTimbre: number;
	modifyIntensity: number;
}

const TONE_VOICE: Record<VideoTone, SpeechCreateParams["voice"]> = {
	humor: "onyx",
	serious: "onyx",
	dramatic: "onyx",
};

const TONE_SPEED: Record<VideoTone, number> = {
	humor: 1.02,
	serious: 0.98,
	dramatic: 0.93,
};

const DEFAULT_VOICE: SpeechCreateParams["voice"] = "onyx";

const FAL_FRENCH_VOICE_PROFILE: Record<VideoTone, FalVoiceProfile> = {
	humor: {
		speed: 1,
		voicePitch: -1,
		modifyPitch: -4,
		modifyTimbre: -6,
		modifyIntensity: 8,
	},
	serious: {
		speed: 0.96,
		voicePitch: -1,
		modifyPitch: -5,
		modifyTimbre: -8,
		modifyIntensity: 0,
	},
	dramatic: {
		speed: 0.92,
		voicePitch: -2,
		modifyPitch: -6,
		modifyTimbre: -10,
		modifyIntensity: 10,
	},
};

const FAL_DEFAULT_VOICE_PROFILE: Record<VideoTone, FalVoiceProfile> = {
	humor: {
		speed: 1.02,
		voicePitch: 0,
		modifyPitch: -3,
		modifyTimbre: -4,
		modifyIntensity: 10,
	},
	serious: {
		speed: 0.98,
		voicePitch: 0,
		modifyPitch: -4,
		modifyTimbre: -5,
		modifyIntensity: 0,
	},
	dramatic: {
		speed: 0.93,
		voicePitch: -1,
		modifyPitch: -5,
		modifyTimbre: -7,
		modifyIntensity: 12,
	},
};

/**
 * Génère l'audio de narration d'une scène via OpenAI TTS.
 * Retourne un Buffer MP3 prêt à être uploadé.
 *
 * La voix est choisie selon le ton, mais on garde une base sobre et masculine
 * pour éviter un rendu trop "cartoon" sur les formats narrator / host.
 * Le rythme vient surtout des pauses et d'une vitesse légèrement contrôlée,
 * pas d'un boost excessif qui rend le TTS artificiel.
 */
export async function generateNarrationAudio(
	narration: string,
	apiKey: string,
	tone?: VideoTone,
	provider: AudioGenerationProvider = "openai",
	language: VideoLanguage = "fr",
): Promise<Buffer> {
	if (provider === "fal") {
		return generateFalNarrationAudio(narration, apiKey, tone, language);
	}

	if (provider !== "openai") {
		throw new Error(`Audio provider non supporte: ${provider}`);
	}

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

async function generateFalNarrationAudio(
	narration: string,
	apiKey: string,
	tone?: VideoTone,
	language: VideoLanguage = "fr",
): Promise<Buffer> {
	fal.config({ credentials: apiKey });

	const formatted = formatForFalTTS(narration);
	const resolvedTone = tone ?? "serious";
	const profile =
		language === "fr"
			? FAL_FRENCH_VOICE_PROFILE[resolvedTone]
			: FAL_DEFAULT_VOICE_PROFILE[resolvedTone];
	const result = await fal.subscribe(FAL_TTS_MODEL, {
		input: {
			prompt: formatted,
			output_format: "url",
			language_boost: mapFalLanguageBoost(language),
			voice_setting: {
				speed: profile.speed,
				emotion: mapFalEmotion(resolvedTone),
				pitch: profile.voicePitch,
				english_normalization: language === "en",
			},
			voice_modify: {
				pitch: profile.modifyPitch,
				timbre: profile.modifyTimbre,
				intensity: profile.modifyIntensity,
			},
		},
	});

	const output = result.data as FalTTSResponse;
	const audioUrl = output.audio?.url;
	if (!audioUrl) {
		throw new Error("No audio URL returned by FAL");
	}

	const response = await fetch(audioUrl);
	if (!response.ok) {
		throw new Error(`Failed to fetch FAL audio: ${response.status}`);
	}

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

function formatForFalTTS(narration: string): string {
	return formatForTTS(narration)
		.replace(/\n+/g, " <#0.25#> ")
		.replace(/\s{2,}/g, " ")
		.trim();
}

function mapFalEmotion(tone?: VideoTone):
	| "happy"
	| "sad"
	| "angry"
	| "fearful"
	| "surprised"
	| "neutral" {
	switch (tone) {
		case "humor":
			return "happy";
		case "dramatic":
			return "fearful";
		case "serious":
		default:
			return "neutral";
	}
}

function mapFalLanguageBoost(language: VideoLanguage): FalLanguageBoost {
	switch (language) {
		case "fr":
			return "French";
		case "en":
			return "English";
		default:
			return "auto";
	}
}
