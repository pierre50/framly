import type {
	ProjectBriefAnalysis,
	SceneCountOption,
	SceneDurationOption,
	TargetDurationOption,
	VideoCharacter,
	VideoTone,
} from "@framly/shared";
import { normalizeNarrativeRole, SCENE_DURATION_OPTIONS as SCENE_DURATION_VALUES } from "@framly/shared";
import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
	StoryPhase,
} from "../index";
import { getNarrativeRoleSet } from "./narrativeRoles";

interface ScenePlanOptions {
	isVlog?: boolean;
	productionProfile?: ProjectBriefAnalysis["productionProfile"] | null;
}

export function buildCharacterInstruction(
	_prompt: string,
	_character: VideoCharacter,
	_tone: VideoTone,
	visualStyle?: CanonicalVisualStyle,
	options?: { isVlog?: boolean; briefAnalysis?: ProjectBriefAnalysis | null },
): string {
	const analysis = options?.briefAnalysis;
	if (options?.isVlog) {
		return "VLOG CENTRAL CREATOR: when the brief contains a creator/vlogger/person, keep that visible person as the recurring central subject. They should face the phone lens, speak to the audience, react in real time, and interact with the nearby world. Do not turn the vlog into empty locations, scenic cutaways, or detached third-person coverage.";
	}
	if (
		analysis?.format === "street_interview" ||
		analysis?.cameraMode === "fixed_interview" ||
		visualStyle === "street_interview"
	) {
		return "STREET INTERVIEW SUBJECT: keep one believable human interviewee as the central subject across scenes. Do not invent a presenter or narrator; the visible person is the source speaker.";
	}
	if (
		analysis?.productionHints.likelyNeedsConsistentCharacter ||
		analysis?.subjectType === "person"
	) {
		return "BRIEF-DRIVEN CENTRAL SUBJECT: when the briefAnalysis or casting bible defines a recurring person, speaker, creator, character, object, or creature, keep that subject recognizable and active across the scenes. Do not invent a new presenter unless the brief asks for one.";
	}
	return "NO FORCED CENTRAL CHARACTER: each scene must have a strong visual subject, but only introduce a recurring human, presenter, or character when the briefAnalysis, storyboard, or casting bible requires it.";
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

function buildFallbackSceneEnergy(order: number, totalScenes: number): string {
	if (order === 1) return "opening";
	if (order === totalScenes) return "resolving";
	return "steady";
}

function buildFallbackSceneAmbience(intent: string): string {
	if (intent === "hook") {
		return "brief-specific opening beat";
	}
	if (intent === "payoff" || intent === "reveal") {
		return "brief-specific final beat";
	}
	if (intent === "escalation" || intent === "climax") {
		return "brief-specific progression beat";
	}
	return "brief-specific development beat";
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

function buildDurationOptions(
	preferredDurations: SceneDurationOption[] | undefined,
): SceneDurationOption[] {
	const preferred = (preferredDurations ?? []).filter((duration) =>
		SCENE_DURATION_VALUES.includes(duration),
	);
	const merged = [...preferred, ...SCENE_DURATION_VALUES];
	return [...new Set(merged)] as SceneDurationOption[];
}

function resolveCadenceDurations(
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	productionProfile?: ProjectBriefAnalysis["productionProfile"] | null,
): SceneDurationOption[] {
	const requestedCount =
		sceneCount ??
		(targetDurationSeconds
			? productionProfile?.sceneCadence.targetSceneCountsByDuration[
					targetDurationSeconds
				]
			: null) ??
		productionProfile?.sceneCadence.targetSceneCount ??
		(targetDurationSeconds
			? PRODUCT_DEFAULT_SCENE_COUNTS[targetDurationSeconds]
			: 4);
	const count = clampSceneCountForTargetDuration(
		requestedCount,
		targetDurationSeconds,
	);
	const durationOptions = buildDurationOptions(
		productionProfile?.sceneCadence.preferredDurations,
	);

	if (!targetDurationSeconds) {
		return Array.from(
			{ length: count },
			() => durationOptions[0] ?? (5 as SceneDurationOption),
		);
	}
	const targetDuration = targetDurationSeconds;

	let bestPlan: SceneDurationOption[] | null = null;
	let bestScore = Number.POSITIVE_INFINITY;
	const currentPlan = new Array<SceneDurationOption>(count);
	const minDuration = Math.min(...SCENE_DURATION_VALUES);
	const maxDuration = Math.max(...SCENE_DURATION_VALUES);

	function search(index: number, total: number, score: number) {
		if (total + (count - index) * minDuration > targetDuration) return;
		if (total + (count - index) * maxDuration < targetDuration) return;
		if (score >= bestScore) return;
		if (index === count) {
			if (total !== targetDuration) return;
			bestPlan = [...currentPlan];
			bestScore = score;
			return;
		}

		durationOptions.forEach((duration, rank) => {
			currentPlan[index] = duration;
			search(index + 1, total + duration, score + rank);
		});
	}

	search(0, 0, 0);

	return (
		bestPlan ??
		Array.from(
			{ length: count },
			() => durationOptions[0] ?? (5 as SceneDurationOption),
		)
	);
}

export function resolveScenePlan(
	_prompt: string,
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	options?: ScenePlanOptions,
): PlannedScene[] {
	const durations = resolveCadenceDurations(
		targetDurationSeconds,
		sceneCount,
		options?.productionProfile,
	);
	const goals = getNarrativeRoleSet(visualStyle, durations.length);

	const scenes = durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Scene ${order}`;
		const narrativeRole = normalizeNarrativeRole(goal);
		const intent = buildFallbackSceneIntent(order, durations.length);
		return {
			order,
			duration,
			narrativeRole,
			goal,
			intent,
			storyPhase: inferStoryPhase(intent, narrativeRole, order, durations.length),
			energy: buildFallbackSceneEnergy(order, durations.length),
			ambience: buildFallbackSceneAmbience(intent),
		};
	});

	return rebalancePlannedSceneDurations(scenes, targetDurationSeconds);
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

function rebalancePlannedSceneDurations(
	scenes: PlannedScene[],
	targetDurationSeconds?: TargetDurationOption,
): PlannedScene[] {
	if (!targetDurationSeconds || scenes.length === 0) {
		return scenes;
	}
	const targetDuration = targetDurationSeconds;

	const currentTotal = scenes.reduce((sum, scene) => sum + scene.duration, 0);
	if (currentTotal === targetDurationSeconds) {
		return scenes;
	}

	const options = SCENE_DURATION_VALUES as readonly SceneDurationOption[];
	const minRemaining = new Array<number>(scenes.length + 1).fill(0);
	const maxRemaining = new Array<number>(scenes.length + 1).fill(0);

	for (let index = scenes.length - 1; index >= 0; index -= 1) {
		minRemaining[index] =
			(minRemaining[index + 1] ?? 0) + Math.min(...options);
		maxRemaining[index] =
			(maxRemaining[index + 1] ?? 0) + Math.max(...options);
	}

	let bestPlan: SceneDurationOption[] | null = null;
	let bestScore = Number.POSITIVE_INFINITY;
	const currentPlan = new Array<SceneDurationOption>(scenes.length);

	function search(index: number, total: number, score: number) {
		if (total + (minRemaining[index] ?? 0) > targetDuration) return;
		if (total + (maxRemaining[index] ?? 0) < targetDuration) return;
		if (score >= bestScore) return;

		if (index === scenes.length) {
			if (total !== targetDuration) return;
			bestPlan = [...currentPlan];
			bestScore = score;
			return;
		}

		const originalDuration = scenes[index]?.duration ?? 5;
		const preferred = [
			originalDuration,
			...options.filter((duration) => duration !== originalDuration),
		];

		for (const duration of preferred) {
			currentPlan[index] = duration;
			search(
				index + 1,
				total + duration,
				score + Math.abs(duration - originalDuration),
			);
		}
	}

	search(0, 0, 0);

	if (!bestPlan) {
		return scenes;
	}

	return scenes.map((scene, index) => ({
		...scene,
		duration: bestPlan?.[index] ?? scene.duration,
	}));
}

export function buildPromptContinuityPack(
	_prompt: string,
	_visualStyle: CanonicalVisualStyle,
): PromptContinuityPack {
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
	_visualStyle: CanonicalVisualStyle,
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
