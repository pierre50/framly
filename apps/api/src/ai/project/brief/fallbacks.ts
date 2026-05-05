import { type ProjectBriefAnalysis } from "@framly/shared";

// ── Local validation ──────────────────────────────────────────────────────────

const INVALID_PROMPTS = new Set([
	"test", "hello", "hi", "salut", "bonjour", "coucou", "prompt", "video",
	"fais une video", "faire une video", "cree une video", "creer une video",
	"make a video", "create a video", "viral video", "video virale",
]);

export function getLocallyInvalidBriefReason(prompt: string): string | null {
	const normalized = prompt
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!normalized) return "empty_prompt";
	if (INVALID_PROMPTS.has(normalized)) return "generic_prompt";
	return null;
}

// ── Minimal fallback ──────────────────────────────────────────────────────────
// Used only when the brief analysis LLM fails completely.
// No format-specific rules — the LLM generates those when it succeeds.

const EMPTY_CONTRACT: ProjectBriefAnalysis["productionContract"] = {
	bibleRules: [],
	storyboardRules: [],
	narrationRules: [],
	imagePromptRules: [],
	videoPromptRules: [],
	negativeRules: [],
};

const EMPTY_PROFILE: ProjectBriefAnalysis["productionProfile"] = {
	formatGrammar: "",
	cameraGrammar: [],
	sceneCadence: { targetSceneCount: null, targetSceneCountsByDuration: {}, preferredDurations: [] },
	narrationGrammar: [],
	imageGrammar: [],
	videoGrammar: [],
	forbiddenRules: [],
	aestheticStyle: null,
};

export function buildFallbackBriefAnalysis(prompt: string): ProjectBriefAnalysis {
	void prompt;
	return {
		category: "knowledge",
		visualStyle: "none",
		confidence: 0.4,
		intent: "explain",
		format: "narrated_short",
		cameraMode: "third_person",
		narrativeDevice: "voiceover",
		subjectType: "concept",
		energy: "calm",
		safetyNotes: [],
		productionContract: EMPTY_CONTRACT,
		productionProfile: EMPTY_PROFILE,
		productionHints: {
			likelyNeedsConsistentCharacter: false,
			likelyNeedsContinuityBible: true,
			recommendedAudioMode: "narration",
			recommendedTemplate: "cinema",
			recommendedTone: "serious",
			recommendedDuration: 30,
			proofMode: null,
		},
	};
}
