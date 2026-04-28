import type {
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
} from "./index";
import { getNarrativeRoleFamily, getNarrativeRoleSet } from "./narrativeRoles";

interface ScenePlanOptions {
	isVlog?: boolean;
}

export function buildCharacterInstruction(
	_prompt: string,
	_character: VideoCharacter,
	_tone: VideoTone,
	visualStyle?: CanonicalVisualStyle,
	options?: { isVlog?: boolean },
): string {
	if (options?.isVlog) {
		return "VLOG CENTRAL CREATOR: when the brief contains a creator/vlogger/person, keep that visible person as the recurring central subject. They should face the phone lens, speak to the audience, react in real time, and interact with the nearby world. Do not turn the vlog into empty locations, scenic cutaways, or detached third-person coverage.";
	}
	if (visualStyle === "street_interview") {
		return "STREET INTERVIEW SUBJECT: keep one believable human interviewee as the central subject across scenes. Do not invent a presenter or narrator; the visible person is the source speaker.";
	}
	if (
		visualStyle === "what_if" ||
		visualStyle === "mashup" ||
		visualStyle === "absurd"
	) {
		return "FLEXIBLE CENTRAL SUBJECT: if the concept becomes stronger through a recurring human, creature, animal, anthropomorphic figure, or iconic social type, let that subject carry the scene. Do not force empty architecture or object-only framing when a character-led image makes the premise clearer and funnier.";
	}
	return "NO CENTRAL CHARACTER: each scene must still have a strong visual subject, but do NOT introduce a human, person, presenter, swimmer, diver, silhouette, or figure as the main focus. Prefer architecture, objects, landscapes, symbols, or empty liminal space as the dominant focal point.";
}

export function usesNarrativeArc(visualStyle: CanonicalVisualStyle): boolean {
	return (
		visualStyle === "historical" ||
		visualStyle === "science" ||
		visualStyle === "documentary" ||
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover" ||
		visualStyle === "what_if" ||
		visualStyle === "mashup" ||
		visualStyle === "absurd" ||
		visualStyle === "body" ||
		visualStyle === "mental" ||
		visualStyle === "pov" ||
		visualStyle === "analog_horror" ||
		visualStyle === "archive_vhs" ||
		visualStyle === "street_interview"
	);
}

function inferSceneIntent(
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const g = goal.toLowerCase();
	if (g.includes("set up") || g.includes("setup")) return "setup";
	if (g.includes("unexpected") || g.includes("hook")) return "hook";
	if (g.includes("cta") || g.includes("aftertaste")) return "payoff";
	if (order === 1) return "hook";
	if (order === totalScenes) return "payoff";
	if (g.includes("climax") || g.includes("twist") || g.includes("punchline")) return "climax";
	if (g.includes("conclusion") || g.includes("reveal")) return "payoff";
	if (g.includes("before") || g.includes("damaged") || g.includes("original")) return "setup";
	if (g.includes("cause")) return "explanation";
	if (g.includes("explanation")) return "explanation";
	if (g.includes("escalation")) return "escalation";
	if (g.includes("distortion")) return "distortion";
	if (g.includes("release")) return "release";
	if (g.includes("exploration")) return "exploration";
	return order < totalScenes / 2 ? "development" : "reveal";
}

export function inferStoryPhase(
	intent: string,
	narrativeRole: string | null | undefined,
	order: number,
	totalScenes: number,
): StoryPhase {
	const role = (narrativeRole ?? "").toLowerCase().replace(/[\s-]+/g, "_");
	if (order === 1 || intent === "hook" || role.includes("hook")) return "hook";
	if (
		role === "cta_aftertaste" ||
		role.includes("cta") ||
		(order === totalScenes &&
			(role.includes("core_lesson") ||
				role.includes("final_impression") ||
				role.includes("aftertaste")))
	)
		return "cta";
	if (
		intent === "climax" ||
		role.includes("twist") ||
		role.includes("punchline") ||
		role.includes("climax") ||
		role.includes("breaking_point")
	)
		return "climax";
	if (
		intent === "payoff" ||
		role.includes("consequence") ||
		role.includes("final_dread") ||
		role.includes("hero_frame") ||
		role.includes("payoff")
	)
		return "payoff";
	// Middle scenes with explicit escalation intent, or late development scenes (after 40% of arc)
	// get "escalation" so the mediaPromptWriter applies progressive frame compression.
	if (
		intent === "escalation" ||
		intent === "escalate" ||
		role.includes("escalation") ||
		(intent === "development" && order > Math.ceil(totalScenes * 0.4))
	)
		return "escalation";
	return "build";
}

function inferSceneEnergy(
	visualStyle: CanonicalVisualStyle,
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const g = goal.toLowerCase();
	const atmospheric = !usesNarrativeArc(visualStyle);

	if (atmospheric) {
		if (order === 1) return "intriguing";
		if (order === totalScenes) return "lingering";
		if (g.includes("distortion")) return "unsettling";
		return "hypnotic";
	}

	if (order === 1) return "urgent";
	if (order === totalScenes) return "decisive";
	if (g.includes("climax")) return "explosive";
	if (g.includes("escalation")) return "rising";
	if (g.includes("cause")) return "tense";
	return "driven";
}

function inferSceneAmbience(
	visualStyle: CanonicalVisualStyle,
	intent: string,
): string {
	switch (visualStyle) {
		case "historical":
			return "grounded historical detail, concrete stakes, period clarity, educational momentum";
		case "science":
			return "clear mechanism visualization, readable cause and effect, grounded educational clarity";
		case "documentary":
			return "observational realism, concrete evidence, believable environment, factual momentum";
		case "construction":
			return intent === "hook"
				? "clear site starting state, visible stakes, strong before-build readability"
				: "grounded physical progression, tools, materials, site continuity, satisfying build logic";
		case "before_after":
			return intent === "hook"
				? "obvious starting state, strong location or object identity, clear transformation setup"
				: "high-contrast transformation beats, satisfying visual upgrade, readable before-and-after logic";
		case "restoration":
			return "aged materials, tactile repair detail, visible wear turning into renewed craft";
		case "makeover":
			return "premium aspirational styling, clean upgrade, polished reveal energy";
		case "what_if":
			return intent === "hook"
				? "immediate divergence from reality, high-contrast reveal, sharp thumbnail readability"
				: "alternate-world logic made visible through strong environmental consequences";
		case "mashup":
			return "impossible crossover made instantly readable through one strong world collision";
		case "absurd":
			return "bold absurd premise, punchy visual contrast, readable comedic escalation";
		case "body":
			return "physical distress or sensation made visible through body signals, weakness, tension, or altered energy";
		case "mental":
			return "subjective perception, emotional drift, dissociation or dread made visually coherent";
		case "street_interview":
			return "raw interview realism, one recurring portrait frame, native source audio feel, subtitle-friendly human testimony";
		default:
			return usesNarrativeArc(visualStyle)
				? "clear readable tension, grounded realism, strong contrast, decisive visual storytelling"
				: "readable atmosphere, clean depth, strong subject separation, emotionally coherent mood";
	}
}

const TRANSFORM_PRESET_DURATIONS: Record<TargetDurationOption, SceneDurationOption[]> = {
	15: [3, 5, 7],
	30: [3, 5, 5, 7, 10],
	45: [3, 5, 5, 5, 7, 10, 10],
	60: [3, 5, 5, 5, 5, 7, 10, 10, 10],
};

const DYNAMIC_PRESET_DURATIONS: Record<TargetDurationOption, SceneDurationOption[]> = {
	15: [3, 3, 3, 3, 3],
	30: [3, 3, 3, 3, 3, 5, 5, 5],
	45: [3, 3, 5, 5, 5, 7, 7, 10],
	60: [3, 3, 3, 3, 5, 5, 7, 7, 7, 10],
};

const BALANCED_PRESET_DURATIONS: Record<TargetDurationOption, SceneDurationOption[]> = {
	15: [3, 5, 7],
	30: [3, 3, 5, 5, 7, 7],
	45: [3, 3, 5, 5, 5, 7, 7, 10],
	60: [3, 3, 5, 5, 7, 7, 10, 10, 10],
};

const ATMOSPHERIC_PRESET_DURATIONS: Record<
	TargetDurationOption,
	SceneDurationOption[]
> = {
	15: [5, 5, 5],
	30: [5, 5, 5, 5, 5, 5],
	45: [5, 5, 5, 5, 5, 5, 5, 10],
	60: [5, 5, 5, 5, 5, 5, 5, 5, 5, 10],
};

const STREET_INTERVIEW_PRESET_DURATIONS: Record<
	TargetDurationOption,
	SceneDurationOption[]
> = {
	15: [10],
	30: [10, 10, 10],
	45: [10, 10, 10, 10],
	60: [10, 10, 10, 10, 10, 10],
};

const VLOG_PRESET_DURATIONS: Record<TargetDurationOption, SceneDurationOption[]> = {
	15: [5, 5, 5],
	30: [5, 5, 5, 5, 5, 5],
	45: [5, 5, 5, 5, 5, 5, 5, 5, 5],
	60: [5, 5, 5, 5, 5, 7, 7, 7, 7, 7],
};

function resolveTransformScenePlan(
	visualStyle: "construction" | "before_after" | "restoration" | "makeover",
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
): PlannedScene[] {
	const durations =
		(targetDurationSeconds ? TRANSFORM_PRESET_DURATIONS[targetDurationSeconds] : null) ??
		Array.from(
			{ length: sceneCount ?? 4 },
			(_, i) => (i === 0 ? 5 : 7) as SceneDurationOption,
		);
	const goals = getNarrativeRoleSet(visualStyle, durations.length);
	const scenes = durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Phase ${order}`;
		const narrativeRole = normalizeNarrativeRole(goal);
		const intent = inferSceneIntent(goal, order, durations.length);
		return {
			order,
			duration,
			narrativeRole,
			goal,
			intent,
			storyPhase: inferStoryPhase(intent, narrativeRole, order, durations.length),
			energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
			ambience: inferSceneAmbience(visualStyle, intent),
		};
	});

	return rebalancePlannedSceneDurations(scenes, targetDurationSeconds);
}

function resolveDefaultPresetDurations(
	visualStyle: CanonicalVisualStyle,
): Record<TargetDurationOption, SceneDurationOption[]> {
	switch (getNarrativeRoleFamily(visualStyle)) {
		case "knowledge":
		case "documentary":
		case "speculative":
		case "embodied":
		case "evidence":
			return DYNAMIC_PRESET_DURATIONS;
		case "memory":
		case "editorial":
		case "atmospheric":
			return ATMOSPHERIC_PRESET_DURATIONS;
		default:
			return BALANCED_PRESET_DURATIONS;
	}
}

export function resolveScenePlan(
	_prompt: string,
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	options?: ScenePlanOptions,
): PlannedScene[] {
	if (visualStyle === "street_interview") {
		const durations =
			(targetDurationSeconds
				? STREET_INTERVIEW_PRESET_DURATIONS[targetDurationSeconds]
				: null) ??
			Array.from(
				{ length: sceneCount ?? 4 },
				() => 10 as SceneDurationOption,
			);
		const goals = getNarrativeRoleSet(visualStyle, durations.length);
		return durations.map((duration, index) => {
			const order = index + 1;
			const goal = goals[index] ?? `Interview beat ${order}`;
			const narrativeRole = normalizeNarrativeRole(goal);
			const intent = inferSceneIntent(goal, order, durations.length);
			return {
				order,
				duration,
				narrativeRole,
				goal,
				intent,
				storyPhase: inferStoryPhase(intent, narrativeRole, order, durations.length),
				energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
				ambience: inferSceneAmbience(visualStyle, intent),
			};
		});
	}

	if (
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover"
	) {
		return resolveTransformScenePlan(visualStyle, targetDurationSeconds, sceneCount);
	}

	const presetDurations = options?.isVlog
		? VLOG_PRESET_DURATIONS
		: resolveDefaultPresetDurations(visualStyle);
	const fallbackCount = sceneCount ?? 4;
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from(
			{ length: fallbackCount },
			(_, index) =>
				(options?.isVlog ? 5 : index === 0 ? 3 : 5) as SceneDurationOption,
		);
	const goals = getNarrativeRoleSet(visualStyle, durations.length);

	const scenes = durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Scene ${order}`;
		const narrativeRole = normalizeNarrativeRole(goal);
		const intent = inferSceneIntent(goal, order, durations.length);
		return {
			order,
			duration,
			narrativeRole,
			goal,
			intent,
			storyPhase: inferStoryPhase(intent, narrativeRole, order, durations.length),
			energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
			ambience: inferSceneAmbience(visualStyle, intent),
		};
	});

	return rebalancePlannedSceneDurations(scenes, targetDurationSeconds);
}

export function getPlanningBiasInstruction(
	visualStyle: CanonicalVisualStyle,
): string {
	switch (visualStyle) {
		case "historical":
			return "For historical explainers, prefer short, punchy beats: actor -> cause -> escalation -> consequence -> takeaway. Reserve longer beats for one major turning point only.";
		case "science":
			return "For science explainers, prefer short, punchy beats: symptom or hook -> mechanism -> consequence -> takeaway. Keep explanations compact and visual.";
		case "documentary":
			return "For documentary topics, prefer short, readable beats: real-world observation -> process -> proof -> payoff. Do not let scenes linger without new information.";
		case "construction":
			return "For construction topics, show the site or object before the work starts, then concrete build phases matching the actual prompt subject, then the finished reveal. Let the prompt determine what is being built — do not impose a generic build scenario.";
		case "before_after":
			return "For before/after topics, establish the clear starting state first, then show the transformation beats that match the actual subject of the prompt, then the final high-contrast reveal.";
		case "restoration":
			return "For restoration topics, show the damaged or worn state first, then concrete repair or renewal steps that match the actual subject, then the fully restored reveal.";
		case "makeover":
			return "For makeover topics, show the original ordinary state first, then the upgrade or styling steps that match the actual subject, then the polished final reveal.";
		case "what_if":
			return "For what-if topics, use a speculative short-form sequence with fast beat turnover: set up the alternate world's stakes, then show one unexpected normal action, explain or escalate the world logic, land a twist or punchline, then leave an aftertaste/question rather than a generic ending.";
		case "mashup":
			return "For mashups, use a speculative short-form sequence with fast beat turnover: set up the collision's stakes, then show one unexpected normal action from that collision, explain or escalate the logic, land a twist or punchline, then leave an aftertaste/question rather than a generic ending.";
		case "absurd":
			return "For absurd topics, use a speculative short-form sequence with very compact beats: setup with stakes -> unexpected action hook -> escalation -> punchline/twist -> aftertaste. Keep the joke logical, not random.";
		case "body":
			return "For body-feeling topics, move through concrete physical symptoms and visible bodily consequences.";
		case "mental":
			return "For mental-state topics, move through perception shifts, isolation, emotional escalation, or dissociation.";
		case "pov":
			return "For POV topics, make each beat feel immediate, sensory, and directly experienced by the viewer.";
		case "street_interview":
			return "For street interviews, keep one speaker and one recurring interview frame. Prefer 10-second beats because the shot is fixed and spoken. Structure the narration like native-language spoken testimony: hook quote -> life context -> turning point -> hard truth -> lesson.";
		default:
			return "Prefer a punchy short-form progression with compact beats and clear progression. Treat 10-second scenes as exceptional, not default.";
	}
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

function getNarrativeRoleDurationPreference(
	narrativeRole: string | null | undefined,
): SceneDurationOption[] {
	const role = (narrativeRole ?? "").toLowerCase();

	if (
		role.includes("hook") ||
		role.includes("aftertaste") ||
		role.includes("takeaway") ||
		role.includes("final impression")
	) {
		return [3, 5, 7, 10];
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
		return [5, 3, 7, 10];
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
		return [5, 7, 3, 10];
	}

	if (
		role.includes("lingering") ||
		role.includes("deepening") ||
		role.includes("distortion") ||
		role.includes("exploration") ||
		role.includes("hero frame")
	) {
		return [7, 10, 5, 3];
	}

	if (role.includes("interview") || role.includes("lesson") || role.includes("advice")) {
		return [10, 7, 5, 3];
	}

	return [5, 3, 7, 10];
}

function rebalancePlannedSceneDurations(
	scenes: PlannedScene[],
	targetDurationSeconds?: TargetDurationOption,
): PlannedScene[] {
	if (!targetDurationSeconds || scenes.length === 0) {
		return scenes;
	}

	const currentTotal = scenes.reduce((sum, scene) => sum + scene.duration, 0);
	if (currentTotal === targetDurationSeconds) {
		return scenes;
	}

	const options = SCENE_DURATION_VALUES as readonly SceneDurationOption[];
	const minRemaining = new Array<number>(scenes.length + 1).fill(0);
	const maxRemaining = new Array<number>(scenes.length + 1).fill(0);

	for (let index = scenes.length - 1; index >= 0; index -= 1) {
		minRemaining[index] = minRemaining[index + 1] + Math.min(...options);
		maxRemaining[index] = maxRemaining[index + 1] + Math.max(...options);
	}

	let bestPlan: SceneDurationOption[] | null = null;
	let bestScore = Number.POSITIVE_INFINITY;
	const currentPlan = new Array<SceneDurationOption>(scenes.length);

	function search(index: number, total: number, score: number) {
		if (total + minRemaining[index] > targetDurationSeconds) return;
		if (total + maxRemaining[index] < targetDurationSeconds) return;
		if (score >= bestScore) return;

		if (index === scenes.length) {
			if (total !== targetDurationSeconds) return;
			bestPlan = [...currentPlan];
			bestScore = score;
			return;
		}

		const preferred = getNarrativeRoleDurationPreference(
			scenes[index]?.narrativeRole ?? scenes[index]?.goal,
		);

		for (const duration of preferred) {
			currentPlan[index] = duration;
			const originalDuration = scenes[index]?.duration ?? 5;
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
	visualStyle: CanonicalVisualStyle,
): PromptContinuityPack {
	if (
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover"
	) {
		return {
			continuityFocus:
				"Keep the exact same physical location, object, or room identity across every scene. Every scene must show a clearly different stage of the transformation while maintaining recognizable visual anchors from the starting state.",
			requiredElements: [
				"the starting state clearly established and recognizable in scene 1",
				"visible physical materials, tools, or tangible change at each work phase",
				"the same dominant location or object present as a through-line",
				"a satisfying high-contrast reveal or finished state in the final scene",
			],
			forbiddenElements: [
				"stock footage feel or generic work imagery unrelated to the actual subject",
				"floating text overlays or before/after graphic captions inside the frame",
				"abstract mood shots instead of concrete physical transformation progress",
				"a different location or object substituted for the one established in scene 1",
			],
			imageTemplate:
				"exact current transformation state + specific material and surface detail + environment anchors from scene 1 + camera angle that highlights the visible change + lighting consistent with the work context",
			videoTemplate:
				"slow forward push or reveal motion that exposes the physical change happening in this beat — let the transformation itself be the motion",
		};
	}

	return {
		continuityFocus:
			"Keep the same world logic, subject identity, and escalation coherent across scenes.",
		requiredElements: [
			"one dominant beat per scene",
			"clear scene-to-scene progression",
		],
		forbiddenElements: ["generic filler", "contradictory imagery"],
		imageTemplate:
			"camera angle + dominant subject + visible action + clear environment + concrete details + mood",
		videoTemplate: "one clear camera move tied to the scene beat",
	};
}

export function buildSceneContinuityContext(
	plannedScenes: PlannedScene[],
	index: number,
	visualStyle: CanonicalVisualStyle,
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
		`Type progression bias: ${getPlanningBiasInstruction(visualStyle)}`,
	]
		.filter(Boolean)
		.join(" ");
}
