import type {
	ProjectBriefAnalysis,
	SceneCountOption,
	SceneDurationOption,
	TargetDurationOption,
	VideoCharacter,
	VideoTone,
} from "@framly/shared";
import { normalizeNarrativeRole, SCENE_DURATION_OPTIONS as SCENE_DURATION_VALUES } from "@framly/shared";
import type { CanonicalVisualStyle, StoryPhase } from "../index";
import { getNarrativeRolePreferredDuration, getNarrativeRoleSet } from "./narrativeRoles";

export interface PromptContinuityPack {
	continuityFocus: string;
	requiredElements: string[];
	forbiddenElements: string[];
	imageTemplate: string;
	videoTemplate: string;
}

export interface PlannedScene {
	order: number;
	duration: SceneDurationOption;
	narrativeRole?: string;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	storyPhase: StoryPhase;
}

interface ScenePlanOptions {
	isVlog?: boolean;
	productionProfile?: ProjectBriefAnalysis["productionProfile"] | null;
}

type CharacterMode = "vlog" | "street_interview" | "consistent_subject" | "none";

function detectCharacterMode(
	visualStyle: CanonicalVisualStyle | undefined,
	options?: { isVlog?: boolean; briefAnalysis?: ProjectBriefAnalysis | null },
): CharacterMode {
	if (options?.isVlog) return "vlog";
	const analysis = options?.briefAnalysis;
	if (
		analysis?.format === "street_interview" ||
		analysis?.cameraMode === "fixed_interview" ||
		visualStyle === "street_interview"
	) return "street_interview";
	if (analysis?.productionHints.likelyNeedsConsistentCharacter || analysis?.subjectType === "person")
		return "consistent_subject";
	return "none";
}

const CHARACTER_INSTRUCTIONS: Record<CharacterMode, string> = {
	vlog:               "VLOG CENTRAL CREATOR: when the brief contains a creator/vlogger/person, keep that visible person as the recurring central subject. They should face the phone lens, speak to the audience, react in real time, and interact with the nearby world. Do not turn the vlog into empty locations, scenic cutaways, or detached third-person coverage.",
	street_interview:   "STREET INTERVIEW SUBJECT: keep one believable human interviewee as the central subject across scenes. Do not invent a presenter or narrator; the visible person is the source speaker.",
	consistent_subject: "BRIEF-DRIVEN CENTRAL SUBJECT: when the briefAnalysis or casting bible defines a recurring person, speaker, creator, character, object, or creature, keep that subject recognizable and active across the scenes. Do not invent a new presenter unless the brief asks for one.",
	none:               "NO FORCED CENTRAL CHARACTER: each scene must have a strong visual subject, but only introduce a recurring human, presenter, or character when the briefAnalysis, storyboard, or casting bible requires it.",
};

export function buildCharacterInstruction(
	_prompt: string,
	_character: VideoCharacter,
	_tone: VideoTone,
	visualStyle?: CanonicalVisualStyle,
	options?: { isVlog?: boolean; briefAnalysis?: ProjectBriefAnalysis | null },
): string {
	return CHARACTER_INSTRUCTIONS[detectCharacterMode(visualStyle, options)];
}

function buildFallbackSceneIntent(order: number, totalScenes: number): string {
	if (order === 1) return "hook";
	if (order === totalScenes) return "payoff";
	if (order > Math.ceil(totalScenes * 0.6)) return "escalation";
	return "development";
}

export function inferStoryPhase(
	intent: string,
	_narrativeRole: string | null | undefined,
	order: number,
	totalScenes: number,
): StoryPhase {
	if (order === 1 || intent === "hook") return "hook";
	if (intent === "climax") return "climax";
	if (intent === "payoff" || order === totalScenes) return "payoff";
	if (intent === "escalation" || intent === "escalate") return "escalation";
	return "build";
}

// Styles where a comment-trigger question at the end is natural and viral.
// Atmospheric and embodied styles end silently — a CTA would break the mood.
const CTA_COMPATIBLE_STYLES = new Set<CanonicalVisualStyle>([
	"what_if",
	"historical",
	"science",
	"documentary",
	"mashup",
	"absurd",
	"construction",
	"before_after",
	"restoration",
	"makeover",
	"tutorial",
]);

function applyCTAToLastScene(
	scenes: PlannedScene[],
	visualStyle: CanonicalVisualStyle,
): PlannedScene[] {
	if (!CTA_COMPATIBLE_STYLES.has(visualStyle) || scenes.length === 0) return scenes;
	return scenes.map((scene, index) =>
		index === scenes.length - 1 ? { ...scene, storyPhase: "cta" as StoryPhase } : scene,
	);
}

function buildFallbackSceneEnergy(order: number, totalScenes: number): string {
	if (order === 1) return "opening";
	if (order === totalScenes) return "resolving";
	return "steady";
}

function buildFallbackSceneAmbience(intent: string): string {
	switch (intent) {
		case "hook":                   return "brief-specific opening beat";
		case "payoff": case "reveal":  return "brief-specific final beat";
		case "escalation": case "climax": return "brief-specific progression beat";
		default:                       return "brief-specific development beat";
	}
}

const PRODUCT_DEFAULT_SCENE_COUNTS: Record<TargetDurationOption, SceneCountOption> = {
	15: 3,
	30: 6,
	45: 8,
	60: 9,
};

function clampSceneCountForTargetDuration(
	count: number,
	targetDurationSeconds?: TargetDurationOption,
): SceneCountOption {
	const maxProductCount = 10;
	const minPossible = targetDurationSeconds
		? Math.ceil(targetDurationSeconds / Math.max(...SCENE_DURATION_VALUES))
		: 1;
	const maxPossible = targetDurationSeconds
		? Math.floor(targetDurationSeconds / Math.min(...SCENE_DURATION_VALUES))
		: maxProductCount;
	return Math.min(
		Math.max(Math.round(count), minPossible),
		Math.min(maxPossible, maxProductCount),
	) as SceneCountOption;
}

function resolveSceneCount(
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	productionProfile?: ProjectBriefAnalysis["productionProfile"] | null,
): number {
	const productDefault = targetDurationSeconds
		? (PRODUCT_DEFAULT_SCENE_COUNTS[targetDurationSeconds] ?? 4)
		: 4;
	// Explicit user selection always wins — don't apply the floor
	if (sceneCount != null) {
		return clampSceneCountForTargetDuration(sceneCount, targetDurationSeconds);
	}
	const briefSuggestion =
		(targetDurationSeconds
			? productionProfile?.sceneCadence.targetSceneCountsByDuration[targetDurationSeconds]
			: null) ?? productionProfile?.sceneCadence.targetSceneCount ?? null;
	// Brief cadence reflects format pacing, not content density.
	// Product default is the granularity floor — prevents over-compression of dense narratives.
	const resolved =
		briefSuggestion != null ? Math.max(briefSuggestion, productDefault) : productDefault;
	return clampSceneCountForTargetDuration(resolved, targetDurationSeconds);
}

export function resolveScenePlan(
	_prompt: string,
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	options?: ScenePlanOptions,
): PlannedScene[] {
	const count = resolveSceneCount(targetDurationSeconds, sceneCount, options?.productionProfile);
	const goals = getNarrativeRoleSet(visualStyle, count, options?.isVlog);

	const scenes = goals.map((goal, index) => {
		const order = index + 1;
		const narrativeRole = normalizeNarrativeRole(goal);
		// For vlogs, middle scenes are high-energy independent moments, not causal story steps.
		// Using intent=development/storyPhase=build causes the LLM to write context-setting scenes.
		const baseIntent = buildFallbackSceneIntent(order, count);
		const intent =
			options?.isVlog && order > 1 && order < count ? "escalation" : baseIntent;
		// Suggest duration based on narrative role + style pacing.
		// The storyboard LLM will adjust these to fit the target and the content.
		const duration = getNarrativeRolePreferredDuration(goal, visualStyle, options?.isVlog);
		return {
			order,
			duration,
			narrativeRole,
			goal,
			intent,
			storyPhase: inferStoryPhase(intent, narrativeRole, order, count),
			energy: buildFallbackSceneEnergy(order, count),
			ambience: buildFallbackSceneAmbience(intent),
		};
	});

	// Rebalance suggestions to hit the target total — the LLM can still override.
	const rebalanced = rebalancePlannedSceneDurations(scenes, targetDurationSeconds);
	return applyCTAToLastScene(rebalanced, visualStyle);
}

export function getNarrativeRoleDurationGuidance(
	narrativeRole: string | null | undefined,
): string {
	const role = (narrativeRole ?? "").toLowerCase();

	if (
		role.includes("hook") ||
		role.includes("aftertaste") ||
		role.includes("takeaway") ||
		role.includes("final impression")
	) {
		return "prefer 3-5s; this beat should land fast";
	}

	if (
		role.includes("setup") ||
		role.includes("subject") ||
		role.includes("cause") ||
		role.includes("process") ||
		role.includes("proof") ||
		role.includes("development") ||
		role.includes("context")
	) {
		return "prefer 5s; use 7s only if the beat really needs one extra turn";
	}

	if (
		role.includes("escalation") ||
		role.includes("climax") ||
		role.includes("twist") ||
		role.includes("punchline") ||
		role.includes("consequence") ||
		role.includes("turning point") ||
		role.includes("hard truth")
	) {
		return "prefer 5-7s; keep it tense and avoid dragging";
	}

	if (
		role.includes("lingering") ||
		role.includes("deepening") ||
		role.includes("distortion") ||
		role.includes("exploration") ||
		role.includes("hero frame")
	) {
		return "5-10s can work if the style is intentionally atmospheric";
	}

	if (role.includes("interview") || role.includes("lesson") || role.includes("advice")) {
		return "7-10s can work when spoken testimony or practical advice needs room";
	}

	return "default to 5s; use 3s for pure impact and 7-10s only when the beat truly needs more breathing room";
}

// Generic duration rebalancer — adjusts durations minimally to reach targetDurationSeconds.
// Exported so creativeDirection.ts can validate LLM-chosen durations post-hoc.
export function rebalanceDurations<T extends { duration: SceneDurationOption }>(
	scenes: T[],
	targetDurationSeconds?: TargetDurationOption,
): T[] {
	if (!targetDurationSeconds || scenes.length === 0) return scenes;

	const target = targetDurationSeconds;
	const currentTotal = scenes.reduce((sum, scene) => sum + scene.duration, 0);
	if (currentTotal === target) return scenes;

	const options = SCENE_DURATION_VALUES as readonly SceneDurationOption[];
	const minRemaining = new Array<number>(scenes.length + 1).fill(0);
	const maxRemaining = new Array<number>(scenes.length + 1).fill(0);

	for (let index = scenes.length - 1; index >= 0; index -= 1) {
		minRemaining[index] = (minRemaining[index + 1] ?? 0) + Math.min(...options);
		maxRemaining[index] = (maxRemaining[index + 1] ?? 0) + Math.max(...options);
	}

	let bestPlan: SceneDurationOption[] | null = null;
	let bestScore = Number.POSITIVE_INFINITY;
	const currentPlan = new Array<SceneDurationOption>(scenes.length);

	function search(index: number, total: number, score: number) {
		if (total + (minRemaining[index] ?? 0) > target) return;
		if (total + (maxRemaining[index] ?? 0) < target) return;
		if (score >= bestScore) return;
		if (index === scenes.length) {
			if (total !== target) return;
			bestPlan = [...currentPlan];
			bestScore = score;
			return;
		}
		const originalDuration = scenes[index]?.duration ?? 5;
		const preferred = [originalDuration, ...options.filter((d) => d !== originalDuration)];
		for (const duration of preferred) {
			currentPlan[index] = duration;
			search(index + 1, total + duration, score + Math.abs(duration - originalDuration));
		}
	}

	search(0, 0, 0);
	if (!bestPlan) return scenes;
	return scenes.map((scene, index) => ({ ...scene, duration: bestPlan?.[index] ?? scene.duration }));
}

function rebalancePlannedSceneDurations(
	scenes: PlannedScene[],
	targetDurationSeconds?: TargetDurationOption,
): PlannedScene[] {
	return rebalanceDurations(scenes, targetDurationSeconds);
}

export function buildPromptContinuityPack(): PromptContinuityPack {
	return {
		continuityFocus:
			"Keep the continuity rules generated by briefAnalysis and the project bible visible across scenes.",
		requiredElements: [
			"one dominant beat per scene",
			"clear scene-to-scene progression",
			"stable recurring identities, places, objects, or world rules only when the brief or bible requires them",
		],
		forbiddenElements: [
			"generic filler",
			"contradictory imagery",
			"hidden backend-only continuity assumptions not present in the brief, storyboard, or bible",
		],
		imageTemplate:
			"camera angle + dominant subject + visible action + clear environment + continuity anchor from brief/bible + concrete details",
		videoTemplate:
			"one clear camera move tied to the scene beat and consistent with productionProfile cameraGrammar",
	};
}

export function buildSceneContinuityContext(
	plannedScenes: PlannedScene[],
	index: number,
): string {
	const current = plannedScenes[index];
	if (!current) return "";

	const previousGoal = index > 0 ? plannedScenes[index - 1]?.goal : null;
	const nextGoal =
		index < plannedScenes.length - 1 ? plannedScenes[index + 1]?.goal : null;

	return [
		`Current scene goal: ${current.goal}.`,
		`Current intent: ${current.intent}.`,
		`Current ambience: ${current.ambience}.`,
		previousGoal ? `Previous scene: ${previousGoal}.` : null,
		nextGoal ? `Next scene: ${nextGoal}.` : null,
	]
		.filter(Boolean)
		.join(" ");
}
