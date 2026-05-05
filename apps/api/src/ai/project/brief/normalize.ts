import {
	getVisualStyleCategory,
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import { buildFallbackBriefAnalysis } from "./fallbacks";

// ── RawBriefAnalysis ──────────────────────────────────────────────────────────
// Shape returned by the LLM before normalization.

export interface RawBriefAnalysis {
	isVideoBrief?: unknown;
	rejectionReason?: unknown;
	visualStyle?: string;
	confidence?: number;
	intent?: string;
	format?: string;
	cameraMode?: string;
	narrativeDevice?: string;
	subjectType?: string;
	energy?: string;
	safetyNotes?: unknown;
	productionContract?: {
		bibleRules?: unknown;
		storyboardRules?: unknown;
		narrationRules?: unknown;
		imagePromptRules?: unknown;
		videoPromptRules?: unknown;
		negativeRules?: unknown;
	};
	productionProfile?: {
		formatGrammar?: unknown;
		cameraGrammar?: unknown;
		sceneCadence?: {
			targetSceneCount?: unknown;
			targetSceneCountsByDuration?: unknown;
			preferredDurations?: unknown;
		};
		narrationGrammar?: unknown;
		imageGrammar?: unknown;
		videoGrammar?: unknown;
		forbiddenRules?: unknown;
		aestheticStyle?: unknown;
	};
	productionHints?: {
		likelyNeedsConsistentCharacter?: unknown;
		likelyNeedsContinuityBible?: unknown;
		recommendedAudioMode?: unknown;
		recommendedTemplate?: unknown;
		recommendedTone?: unknown;
		recommendedDuration?: unknown;
		proofMode?: unknown;
	};
}

// ── Primitive normalizers ─────────────────────────────────────────────────────

export function normalizeRuleList(value: unknown, fallback: string[]): string[] {
	const source = Array.isArray(value) ? value : fallback;
	return source
		.map((item) => (typeof item === "string" ? item.trim() : ""))
		.filter(Boolean)
		.slice(0, 8);
}

function normalizeSceneCount(value: unknown): number | null {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10
		? value
		: null;
}

function normalizeSceneCountsByDuration(
	value: unknown,
	fallback: Partial<Record<TargetDurationOption, number>> = {},
): Partial<Record<TargetDurationOption, number>> {
	const raw =
		value && typeof value === "object" && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: {};
	const result: Partial<Record<TargetDurationOption, number>> = {};
	for (const duration of [15, 30, 45, 60] as const) {
		const count = normalizeSceneCount(raw[String(duration)] ?? fallback[duration]);
		if (count) result[duration] = count;
	}
	return result;
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
	return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
}

function pickDuration(value: unknown, fallback: TargetDurationOption): TargetDurationOption {
	return value === 15 || value === 30 || value === 45 || value === 60 ? value : fallback;
}

// ── Style clamping ────────────────────────────────────────────────────────────

type Energy = "calm" | "tense" | "fast" | "absurd" | "premium" | "eerie";

function clampEnergyForStyle(energy: Energy, visualStyle: VideoVisualStyle): Energy {
	switch (visualStyle) {
		case "what_if":
		case "mashup":
			return "fast";
		case "absurd":
			return "absurd";
		case "historical":
		case "science":
		case "documentary":
		case "pov":
			return energy === "premium" ? "tense" : energy;
		case "body":
		case "mental":
			return energy === "premium" || energy === "calm" ? "tense" : energy;
		case "tutorial":
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return energy === "premium" ? "calm" : energy;
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
			return energy === "premium" ? "eerie" : energy;
		default:
			return energy;
	}
}

function clampToneForEnergy(tone: VideoTone, energy: Energy): VideoTone {
	switch (energy) {
		case "absurd":
			return "humor";
		case "eerie":
			return tone === "humor" ? "dramatic" : tone;
		default:
			return tone;
	}
}

// ── Production profile normalizer ─────────────────────────────────────────────

export function normalizeProductionProfile(
	value: RawBriefAnalysis["productionProfile"] | null | undefined,
	contract: ProjectBriefAnalysis["productionContract"],
	fallbackSceneCadence: ProjectBriefAnalysis["productionProfile"]["sceneCadence"],
): ProjectBriefAnalysis["productionProfile"] {
	const raw = value && typeof value === "object" ? value : {};
	const cadence =
		raw.sceneCadence && typeof raw.sceneCadence === "object" && !Array.isArray(raw.sceneCadence)
			? raw.sceneCadence
			: {};

	const rawAestheticStyle =
		typeof raw.aestheticStyle === "string"
			? normalizeVideoVisualStyle(raw.aestheticStyle as VideoVisualStyle)
			: null;

	return {
		formatGrammar:
			typeof raw.formatGrammar === "string" && raw.formatGrammar.trim()
				? raw.formatGrammar.trim().slice(0, 240)
				: "",
		cameraGrammar: normalizeRuleList(
			raw.cameraGrammar,
			[...contract.imagePromptRules, ...contract.videoPromptRules].filter((rule) =>
				/camera|lens|frame|shot|handheld|pov|phone/i.test(rule),
			),
		),
		sceneCadence: {
			targetSceneCount:
				normalizeSceneCount(cadence.targetSceneCount) ?? fallbackSceneCadence.targetSceneCount,
			targetSceneCountsByDuration: normalizeSceneCountsByDuration(
				cadence.targetSceneCountsByDuration,
				fallbackSceneCadence.targetSceneCountsByDuration,
			),
			preferredDurations: Array.isArray(cadence.preferredDurations)
				? cadence.preferredDurations.filter(
						(d): d is 3 | 5 | 7 | 10 => d === 3 || d === 5 || d === 7 || d === 10,
					)
				: fallbackSceneCadence.preferredDurations,
		},
		narrationGrammar: normalizeRuleList(raw.narrationGrammar, contract.narrationRules),
		imageGrammar: normalizeRuleList(raw.imageGrammar, contract.imagePromptRules),
		videoGrammar: normalizeRuleList(raw.videoGrammar, contract.videoPromptRules),
		forbiddenRules: normalizeRuleList(raw.forbiddenRules, contract.negativeRules),
		aestheticStyle: rawAestheticStyle && rawAestheticStyle !== "none" ? rawAestheticStyle : null,
	};
}

// ── Main normalization ────────────────────────────────────────────────────────

export function normalizeBriefAnalysis(raw: RawBriefAnalysis | null, prompt: string): ProjectBriefAnalysis {
	if (!raw) return buildFallbackBriefAnalysis(prompt);

	const visualStyle = normalizeVideoVisualStyle(raw.visualStyle as VideoVisualStyle | null | undefined);
	const category = getVisualStyleCategory(visualStyle) ?? "knowledge";
	const isNonNarrationCamera = raw.cameraMode === "phone_vlog" || raw.cameraMode === "raw_handheld";

	const contract = raw.productionContract ?? {};
	const productionContract: ProjectBriefAnalysis["productionContract"] = {
		bibleRules:       normalizeRuleList(contract.bibleRules, []),
		storyboardRules:  normalizeRuleList(contract.storyboardRules, []),
		narrationRules:   normalizeRuleList(contract.narrationRules, []),
		imagePromptRules: normalizeRuleList(contract.imagePromptRules, []),
		videoPromptRules: normalizeRuleList(contract.videoPromptRules, []),
		negativeRules:    normalizeRuleList(contract.negativeRules, []),
	};

	const productionProfile = normalizeProductionProfile(
		raw.productionProfile,
		productionContract,
		{ targetSceneCount: null, targetSceneCountsByDuration: {}, preferredDurations: [] },
	);

	const hints = raw.productionHints ?? {};
	const isAtmospheric = category === "atmospheric";
	const rawEnergy = pick(raw.energy, ["calm", "tense", "fast", "absurd", "premium", "eerie"] as const, isAtmospheric ? "eerie" : "calm");
	const energy = clampEnergyForStyle(rawEnergy, visualStyle);

	const rawTone = pick(
		isNonNarrationCamera ? undefined : hints.recommendedTone,
		["humor", "serious", "dramatic"] as const,
		isAtmospheric ? "dramatic" : "serious",
	) as VideoTone;

	const proofModeAllowed = ["contrast", "process", "accumulation", "testimony", "atmosphere"] as const;

	return {
		category,
		visualStyle,
		confidence: typeof raw.confidence === "number" ? Math.min(Math.max(raw.confidence, 0), 1) : 0.45,
		intent: pick(raw.intent, ["explain", "transform", "interview", "story", "showcase", "meme", "atmosphere"] as const, "explain"),
		format: pick(raw.format, ["narrated_short", "street_interview", "pov_discovery", "before_after", "found_footage", "visual_story", "vlog"] as const, "narrated_short"),
		cameraMode: pick(raw.cameraMode, ["third_person", "first_person_pov", "phone_vlog", "raw_handheld", "fixed_interview", "macro_detail", "surveillance"] as const, "third_person"),
		narrativeDevice: pick(raw.narrativeDevice, ["voiceover", "direct_address", "testimonial", "silent_visual", "dialogue"] as const, "voiceover"),
		subjectType: pick(raw.subjectType, ["person", "place", "object", "process", "concept", "product"] as const, "concept"),
		energy,
		safetyNotes: Array.isArray(raw.safetyNotes)
			? raw.safetyNotes.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean).slice(0, 8)
			: [],
		productionContract,
		productionProfile,
		productionHints: {
			likelyNeedsConsistentCharacter: hints.likelyNeedsConsistentCharacter === true,
			likelyNeedsContinuityBible: hints.likelyNeedsContinuityBible !== false,
			recommendedAudioMode: pick(
				isNonNarrationCamera ? "none" : hints.recommendedAudioMode,
				["narration", "none"] as const,
				"narration",
			) as VideoAudioMode,
			recommendedTemplate: pick(hints.recommendedTemplate, ["cinema", "educatif", "anime"] as const, "cinema") as VideoTemplate,
			recommendedTone: clampToneForEnergy(rawTone, energy),
			recommendedDuration: pickDuration(hints.recommendedDuration, 30),
			proofMode:
				typeof hints.proofMode === "string" && proofModeAllowed.includes(hints.proofMode as typeof proofModeAllowed[number])
					? (hints.proofMode as typeof proofModeAllowed[number])
					: null,
		},
	};
}
