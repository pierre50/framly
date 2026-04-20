import type {
	SceneCountOption,
	TargetDurationOption,
	VideoCharacter,
	VideoTone,
} from "@framly/shared";
import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
} from "./index";

export function buildCharacterInstruction(
	_prompt: string,
	_character: VideoCharacter,
	_tone: VideoTone,
): string {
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
		visualStyle === "archive_vhs"
	);
}

function inferSceneIntent(
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const g = goal.toLowerCase();
	if (order === 1) return "hook";
	if (order === totalScenes) return "payoff";
	if (g.includes("climax")) return "climax";
	if (g.includes("conclusion") || g.includes("reveal")) return "payoff";
	if (g.includes("setup") || g.includes("before") || g.includes("damaged") || g.includes("original")) return "setup";
	if (g.includes("cause")) return "explanation";
	if (g.includes("escalation")) return "escalation";
	if (g.includes("distortion")) return "distortion";
	if (g.includes("release")) return "release";
	if (g.includes("exploration")) return "exploration";
	return order < totalScenes / 2 ? "development" : "reveal";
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
		default:
			return usesNarrativeArc(visualStyle)
				? "clear readable tension, grounded realism, strong contrast, decisive visual storytelling"
				: "readable atmosphere, clean depth, strong subject separation, emotionally coherent mood";
	}
}

const TRANSFORM_PRESET_DURATIONS: Record<TargetDurationOption, Array<5 | 7 | 10>> = {
	15: [5, 5, 5],
	30: [5, 5, 10, 10],
	45: [5, 10, 10, 10, 10],
	60: [10, 10, 10, 10, 10, 10],
};

const TRANSFORM_GOAL_SETS: Record<
	"construction" | "before_after" | "restoration" | "makeover",
	Record<number, string[]>
> = {
	construction: {
		1: ["Finished build reveal"],
		2: ["Site before build", "Finished reveal"],
		3: ["Site before build", "Construction in progress", "Finished reveal"],
		4: ["Site before build", "Groundwork", "Build progress", "Finished reveal"],
		5: ["Site before build", "Groundwork", "Structure", "Finishing work", "Finished reveal"],
		6: ["Site before build", "Site prep", "Foundation", "Structure", "Finishing work", "Finished reveal"],
		7: ["Site before build", "Site prep", "Foundation", "Structure", "Fitting", "Finishing work", "Finished reveal"],
	},
	before_after: {
		1: ["Final transformed state"],
		2: ["Before state", "After contrast"],
		3: ["Before state", "Transformation in progress", "After contrast"],
		4: ["Before state", "First transformation beat", "Second transformation beat", "After contrast"],
		5: ["Before state", "First beat", "Second beat", "Third beat", "After contrast"],
		6: ["Before state", "First beat", "Second beat", "Third beat", "Fourth beat", "After contrast"],
		7: ["Before state", "First beat", "Second beat", "Third beat", "Fourth beat", "Fifth beat", "After contrast"],
	},
	restoration: {
		1: ["Restored reveal"],
		2: ["Damaged starting state", "Restored reveal"],
		3: ["Damaged starting state", "Repair in progress", "Restored reveal"],
		4: ["Damaged starting state", "Detailed repair work", "Finishing and polish", "Restored reveal"],
		5: ["Damaged starting state", "Cleaning and prep", "Core repair", "Finishing and polish", "Restored reveal"],
		6: ["Damaged starting state", "Assessment and cleaning", "Core repair 1", "Core repair 2", "Finishing and polish", "Restored reveal"],
		7: ["Damaged starting state", "Assessment", "Cleaning and prep", "Core repair 1", "Core repair 2", "Finishing and polish", "Restored reveal"],
	},
	makeover: {
		1: ["Polished final reveal"],
		2: ["Original state", "Polished final reveal"],
		3: ["Original state", "Makeover in progress", "Polished final reveal"],
		4: ["Original state", "First upgrade", "Styling and polish", "Polished final reveal"],
		5: ["Original state", "First upgrade", "Second upgrade", "Styling and polish", "Polished final reveal"],
		6: ["Original state", "First upgrade", "Second upgrade", "Third upgrade", "Styling and polish", "Polished final reveal"],
		7: ["Original state", "First upgrade", "Second upgrade", "Third upgrade", "Fourth upgrade", "Styling and polish", "Polished final reveal"],
	},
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
			(_, i) => (i === 0 ? 5 : 7) as 5 | 7 | 10,
		);
	const goalSet = TRANSFORM_GOAL_SETS[visualStyle];
	const goals = goalSet[durations.length] ?? goalSet[4] ?? [];
	return durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Phase ${order}`;
		const intent = inferSceneIntent(goal, order, durations.length);
		return {
			order,
			duration,
			goal,
			intent,
			energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
			ambience: inferSceneAmbience(visualStyle, intent),
		};
	});
}

export function resolveScenePlan(
	_prompt: string,
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
): PlannedScene[] {
	if (
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover"
	) {
		return resolveTransformScenePlan(visualStyle, targetDurationSeconds, sceneCount);
	}

	const isFastPaced =
		visualStyle === "absurd" ||
		visualStyle === "mashup" ||
		visualStyle === "weirdcore" ||
		visualStyle === "ps2";

	const presetDurations: Record<TargetDurationOption, Array<3 | 5 | 7 | 10>> = isFastPaced
		? {
				15: [3, 5, 7],
				30: [3, 5, 5, 7, 10],
				45: [3, 5, 7, 10, 10, 10],
				60: [3, 7, 10, 10, 10, 10, 10],
			}
		: {
				15: [5, 5, 5],
				30: [5, 5, 5, 5, 10],
				45: [5, 5, 5, 10, 10, 10],
				60: [5, 5, 10, 10, 10, 10, 10],
			};
	const narrativeGoalSets: Record<number, string[]> = {
		1: ["Single decisive beat"],
		2: ["Hook", "Conclusion"],
		3: ["Hook", "Cause", "Conclusion"],
		4: ["Hook", "Setup", "Escalation", "Conclusion"],
		5: ["Hook", "Setup", "Escalation", "Climax", "Conclusion"],
		6: ["Hook", "Setup", "Escalation 1", "Escalation 2", "Climax", "Conclusion"],
		7: ["Hook", "Setup", "Escalation 1", "Escalation 2", "Escalation 3", "Climax", "Conclusion"],
	};
	const atmosphericGoalSets: Record<number, string[]> = {
		1: ["Single striking atmosphere"],
		2: ["Entrance", "Afterglow"],
		3: ["Threshold", "Drift", "Release"],
		4: ["Entrance", "Exploration", "Distortion", "Release"],
		5: ["Entrance", "Exploration", "Deepening", "Distortion", "Release"],
		6: ["Entrance", "Exploration", "Deepening 1", "Deepening 2", "Distortion", "Release"],
		7: ["Entrance", "Exploration", "Deepening 1", "Deepening 2", "Deepening 3", "Distortion", "Release"],
	};

	const fallbackCount = sceneCount ?? 4;
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from(
			{ length: fallbackCount },
			(_, index) =>
				(index === 0 ? (isFastPaced ? 3 : 5) : index === fallbackCount - 1 ? 5 : 7) as 3 | 5 | 7 | 10,
		);
	const goalsByStyle = usesNarrativeArc(visualStyle)
		? narrativeGoalSets
		: atmosphericGoalSets;
	const goals = goalsByStyle[durations.length] ?? goalsByStyle[4] ?? [];

	return durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Scene ${order}`;
		const intent = inferSceneIntent(goal, order, durations.length);
		return {
			order,
			duration,
			goal,
			intent,
			energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
			ambience: inferSceneAmbience(visualStyle, intent),
		};
	});
}

export function getPlanningBiasInstruction(
	visualStyle: CanonicalVisualStyle,
): string {
	switch (visualStyle) {
		case "historical":
			return "For historical explainers, prefer actor -> cause -> escalation -> consequence -> takeaway.";
		case "science":
			return "For science explainers, prefer symptom or hook -> mechanism -> consequence -> takeaway.";
		case "documentary":
			return "For documentary topics, prefer real-world observation -> process -> proof -> payoff.";
		case "construction":
			return "For construction topics, show the site or object before the work starts, then concrete build phases matching the actual prompt subject, then the finished reveal. Let the prompt determine what is being built — do not impose a generic build scenario.";
		case "before_after":
			return "For before/after topics, establish the clear starting state first, then show the transformation beats that match the actual subject of the prompt, then the final high-contrast reveal.";
		case "restoration":
			return "For restoration topics, show the damaged or worn state first, then concrete repair or renewal steps that match the actual subject, then the fully restored reveal.";
		case "makeover":
			return "For makeover topics, show the original ordinary state first, then the upgrade or styling steps that match the actual subject, then the polished final reveal.";
		case "what_if":
			return "For what-if topics, open immediately on the changed premise, then escalate the visible consequences.";
		case "mashup":
			return "For mashups, make the impossible crossover obvious immediately, then escalate the collision cleanly.";
		case "absurd":
			return "For absurd topics, use setup -> escalation -> punchline rather than explanatory beats.";
		case "body":
			return "For body-feeling topics, move through concrete physical symptoms and visible bodily consequences.";
		case "mental":
			return "For mental-state topics, move through perception shifts, isolation, emotional escalation, or dissociation.";
		case "pov":
			return "For POV topics, make each beat feel immediate, sensory, and directly experienced by the viewer.";
		default:
			return "Prefer the clearest short-form progression for the user's prompt.";
	}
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
