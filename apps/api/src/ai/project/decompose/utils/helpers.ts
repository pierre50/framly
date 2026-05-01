import {
	getAmbienceTrackById,
	getNarrationCharacterLimit,
	type ProjectLanguage,
	type SceneDurationOption,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoTone,
	type DecomposedScene,
} from "@framly/shared";
import {
	normalizeSceneKeyword as normalizeSceneKeywordFromValidation,
	normalizeSceneNarration as normalizeSceneNarrationFromValidation,
} from "../quality/validation";

export function enforceNarrationCharacterLimit(params: {
	narration: string;
	duration: SceneDurationOption;
	language: ProjectLanguage;
}): string {
	const maxCharacters = getNarrationCharacterLimit(
		params.duration,
		params.language,
	);
	const normalized =
		normalizeSceneNarrationFromValidation(params.narration) ??
		params.narration.trim();

	if (normalized.length <= maxCharacters) {
		return normalized;
	}

	const sentences =
		normalized.match(/[^.!?…]+[.!?…]?/g)?.map((part) => part.trim()) ?? [];
	let shortened = "";

	for (const sentence of sentences) {
		const candidate = shortened ? `${shortened} ${sentence}` : sentence;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	if (shortened) {
		return shortened;
	}

	const clauses = normalized
		.split(/(?<=[,:;])\s+/)
		.map((part) => part.trim())
		.filter(Boolean);
	shortened = "";
	for (const clause of clauses) {
		const candidate = shortened ? `${shortened} ${clause}` : clause;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	if (shortened) {
		return shortened.replace(/[,:;.!?…\s]+$/g, "");
	}

	const words = normalized.split(/\s+/).filter(Boolean);
	shortened = "";
	for (const word of words) {
		const candidate = shortened ? `${shortened} ${word}` : word;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	const cleanShortened = shortened.replace(/[,:;.!?…\s]+$/g, "");
	const lastSentenceBoundary = Math.max(
		cleanShortened.lastIndexOf("."),
		cleanShortened.lastIndexOf("!"),
		cleanShortened.lastIndexOf("?"),
		cleanShortened.lastIndexOf("…"),
	);
	if (lastSentenceBoundary >= 12) {
		return cleanShortened.slice(0, lastSentenceBoundary + 1).trim();
	}

	// No sentence boundary in the word-truncated result — find the last comma/semicolon
	// to cut at a natural clause break rather than leaving a dangling phrase
	const lastClauseBoundary = Math.max(
		cleanShortened.lastIndexOf(","),
		cleanShortened.lastIndexOf(";"),
	);
	if (lastClauseBoundary >= 12) {
		return cleanShortened.slice(0, lastClauseBoundary).trim();
	}

	// No punctuation boundary found — avoid ending on a dangling article, preposition, or
	// conjunction ("du", "de", "le", "la", "les", "un", "une", "au", "aux", "et", "ou", "à").
	// These cut points produce incomplete phrases worse than a one-word trim.
	const DANGLING_WORDS =
		/\s+(du|de|le|la|les|un|une|au|aux|et|ou|à|par|en|sur|sous|dans|vers|avec)$/i;
	const trimmed = cleanShortened.replace(DANGLING_WORDS, "");
	if (trimmed.length >= 8) return trimmed;

	return cleanShortened;
}

export function getNarrationCharacterTargetRange(
	duration: SceneDurationOption,
	language: ProjectLanguage,
): { min: number; ideal: number; max: number } {
	const max = getNarrationCharacterLimit(duration, language);

	return {
		min: Math.max(1, Math.floor(max * 0.85)),
		ideal: Math.max(1, Math.floor(max * 0.95)),
		max,
	};
}

export function normalizeCompactPromptField(
	text?: string | null,
	fallback?: string | null,
): string | null {
	const cleaned =
		normalizeSceneKeywordFromValidation(text) ??
		normalizeSceneKeywordFromValidation(fallback) ??
		null;

	if (!cleaned) return null;
	return cleaned.split(/\s+/).slice(0, 18).join(" ");
}

export function normalizeCharacterId(id: string): string {
	return id
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "");
}

export function normalizeMediaPrompt(text?: string | null): string | null {
	const cleaned = text?.trim().replace(/\s+/g, " ");
	return cleaned ? cleaned.slice(0, 5000) : null;
}

export function normalizeTransitionType(
	value?: string | null,
	intent?: string | null,
): DecomposedScene["transitionType"] {
	const normalized = value?.trim().toLowerCase();
	switch (normalized) {
		case "enter":
		case "approach":
		case "observe":
		case "discover":
		case "escalate":
		case "reveal":
		case "payoff":
			return normalized;
		default:
			break;
	}

	switch (intent?.trim().toLowerCase()) {
		case "hook":
			return "enter";
		case "setup":
		case "development":
			return "observe";
		case "escalation":
			return "escalate";
		case "reveal":
			return "reveal";
		case "climax":
		case "payoff":
			return "payoff";
		default:
			return "discover";
	}
}

export function normalizeSceneSignals(
	value?: Record<string, string | null> | null,
): Record<string, string | null> | null {
	if (!value) return null;

	const entries = Object.entries(value)
		.map(([key, raw]) => {
			const cleanedKey = key.trim();
			if (!cleanedKey) return null;
			// Use a higher word limit for signals than compact fields — scene signals
			// often carry multi-word historical/scientific anchors that lose meaning at 18 words.
			const normalized = normalizeSceneKeywordFromValidation(raw);
			if (!normalized) return null;
			const extended = normalized.split(/\s+/).slice(0, 30).join(" ");
			return extended ? [cleanedKey, extended] : null;
		})
		.filter(
			(entry): entry is [string, string] =>
				Array.isArray(entry) && entry.length === 2,
		)
		.slice(0, 12);

	if (!entries.length) return null;
	return Object.fromEntries(entries);
}

export function buildOutputSettingsInstruction(params: {
	plannedScenes: Array<{ order: number; duration: SceneDurationOption }>;
	targetDurationSeconds?: TargetDurationOption;
	audioMode: VideoAudioMode;
	subtitleEnabled: boolean;
	keepSourceAudioWhenAvailable: boolean;
	ambienceTrackId?: string | null;
}): string {
	const totalDuration = params.plannedScenes.reduce(
		(sum, scene) => sum + scene.duration,
		0,
	);
	const targetDuration = params.targetDurationSeconds ?? totalDuration;
	const durationPlan = params.plannedScenes
		.map((scene) => `scene ${scene.order}: ${scene.duration}s`)
		.join(", ");
	const ambienceTrack = getAmbienceTrackById(params.ambienceTrackId);
	const ambience = ambienceTrack
		? `${ambienceTrack.label}; mood tags: ${ambienceTrack.tags.join(", ")}`
		: "none selected";
	const audio =
		params.audioMode === "none"
			? "no voice-over in the final video"
			: "voice-over narration in the final video";
	const subtitles = params.subtitleEnabled
		? "subtitles may be shown, but the visuals must still carry the story"
		: "subtitles are disabled; do not rely on captions, readable text, title cards, or on-screen writing to explain the story";
	const sourceAudio = params.keepSourceAudioWhenAvailable
		? "source clip audio may remain if the generated clips provide it; do not depend on spoken dialogue"
		: "source clip audio will be muted; communicate through visuals, motion, ambience, and optional narration only";

	return `FORM OUTPUT SETTINGS:
- Requested total duration: ${targetDuration}s; locked generated duration plan: ${totalDuration}s (${durationPlan}).
- Audio: ${audio}.
- Subtitles: ${subtitles}.
- Source clip audio: ${sourceAudio}.
- Selected ambience/music: ${ambience}. Use it only as mood guidance; do not ask the image or video model to create music.`;
}

export function buildEmotionalVisualInstruction(params: {
	audioMode: VideoAudioMode;
	subtitleEnabled: boolean;
	tone: VideoTone;
}): string {
	const needsImageOnlyClarity =
		params.audioMode === "none" && !params.subtitleEnabled;
	const emotionalTone = params.tone === "dramatic" || params.tone === "serious";

	if (!needsImageOnlyClarity && !emotionalTone) {
		return `EMOTIONAL READABILITY:
- Make every scene carry a visible stake through action, reaction, contrast, or consequence.
- Use objects and atmosphere as support, not as a substitute for the scene's main emotional beat.`;
	}

	return `EMOTIONAL READABILITY:
- The emotion must be readable from the image and motion alone, without narration or subtitles.
- When the user's prompt asks for an emotional story, prefer the specific emotional beats written by the user over symbolic atmosphere.
- If the prompt is vague, emotional beats can come from human decisions, separation, hesitation, protective gestures, blocked movement, eye-line, posture, distance between people, and visible tradeoffs.
- Abandoned objects can support the emotion, but they should not replace the main emotional beat when the user's prompt asks for people or vulnerable characters.
- Avoid long purely contemplative empty-street beats in the middle of the video unless the user explicitly asks for that pacing.
- Make sadness come from a specific visible situation, not from generic atmosphere words like "somber", "contemplative", or "haunting".`;
}

export { tryParseJson } from "./json";
