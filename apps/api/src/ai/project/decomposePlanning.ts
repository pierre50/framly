import type {
	SceneCountOption,
	TargetDurationOption,
	VideoCharacter,
	VideoTone,
} from "@framly/shared";
import {
	detectTransformProfile,
	getTransformContinuityPack,
	resolveTransformScenePlan,
} from "./transformProfiles";
import { CHARACTER_DESCRIPTION } from "./decomposeRuleConstants";
import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
} from "./decomposeRules";

const MODERN_CHARACTERS = new Set<VideoCharacter>([
	"everyman",
	"scientist",
	"astronaut",
]);

function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function includesSearchPhrase(text: string, phrase: string): boolean {
	const haystack = ` ${normalizeSearchText(text)} `;
	const needle = ` ${normalizeSearchText(phrase)} `;
	return haystack.includes(needle);
}

function includesAnySearchPhrase(text: string, phrases: string[]): boolean {
	return phrases.some((phrase) => includesSearchPhrase(text, phrase));
}

function isHistoricalTopic(prompt: string): boolean {
	const normalized = normalizeSearchText(prompt);

	return (
		/\b\d{3,4}\b/.test(normalized) ||
		includesAnySearchPhrase(normalized, [
			"empire",
			"rome",
			"romain",
			"romaine",
			"historical",
			"history",
			"histoire",
			"antique",
			"middle age",
			"moyen age",
			"medieval",
			"roi",
			"reine",
			"empereur",
			"revolution",
			"guerre",
			"napoleon",
			"samurai",
			"barbares",
			"apres j c",
			"avant j c",
			"after christ",
			"bc",
			"ad",
		])
	);
}

export function buildCharacterInstruction(
	prompt: string,
	character: VideoCharacter,
	tone: VideoTone,
): string {
	const characterDesc = CHARACTER_DESCRIPTION[character];
	if (!characterDesc) {
		return "NO CENTRAL CHARACTER: each scene must still have a strong visual subject, but do NOT introduce a human, person, presenter, swimmer, diver, silhouette, or figure as the main focus. Prefer architecture, objects, landscapes, symbols, or empty liminal space as the dominant focal point.";
	}

	const historicalTopic = isHistoricalTopic(prompt);
	const modernCharacter = MODERN_CHARACTERS.has(character);
	const groundedTone = tone === "serious" || tone === "dramatic";

	if (historicalTopic && groundedTone && modernCharacter) {
		return `CENTRAL CHARACTER: "${characterDesc}" must stay visually consistent in every scene, but must NOT appear as a literal person inside the historical event. Use them as a present-day narrator or observer in the foreground, while the historical world appears through maps, visions, murals, reflections, miniatures, projections, or reconstructed tableaux behind them.`;
	}

	return `CENTRAL CHARACTER: "${characterDesc}" must be active in every scene and remain visually consistent from scene to scene. Keep the same identity, body design, face or skull structure, outfit, color palette, and silhouette unless the script explicitly requires a change. Do not invent unexplained visual variations.`;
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
	const normalizedGoal = goal.toLowerCase();

	if (order === 1) return "hook";
	if (order === totalScenes) return "payoff";
	if (normalizedGoal.includes("climax")) return "climax";
	if (normalizedGoal.includes("conclusion")) return "payoff";
	if (normalizedGoal.includes("setup")) return "setup";
	if (normalizedGoal.includes("cause")) return "explanation";
	if (normalizedGoal.includes("escalation")) return "escalation";
	if (normalizedGoal.includes("distortion")) return "distortion";
	if (normalizedGoal.includes("release")) return "release";
	if (normalizedGoal.includes("exploration")) return "exploration";
	return order < totalScenes / 2 ? "development" : "reveal";
}

function inferSceneEnergy(
	visualStyle: CanonicalVisualStyle,
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const normalizedGoal = goal.toLowerCase();
	const atmospheric = !usesNarrativeArc(visualStyle);

	if (atmospheric) {
		if (order === 1) return "intriguing";
		if (order === totalScenes) return "lingering";
		if (normalizedGoal.includes("distortion")) return "unsettling";
		return "hypnotic";
	}

	if (order === 1) return "urgent";
	if (order === totalScenes) return "decisive";
	if (normalizedGoal.includes("climax")) return "explosive";
	if (normalizedGoal.includes("escalation")) return "rising";
	if (normalizedGoal.includes("cause")) return "tense";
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
				? "clear chantier starting state, visible stakes, strong before-build readability"
				: "grounded physical progression, tools, materials, site continuity, satisfying build logic";
		case "before_after":
			return intent === "hook"
				? "obvious starting state, strong room or object identity, clear transformation setup"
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

export function resolveScenePlan(
	prompt: string,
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
		return resolveTransformScenePlan(
			detectTransformProfile(prompt),
			targetDurationSeconds,
			sceneCount,
		);
	}

	const presetDurations: Record<TargetDurationOption, Array<5 | 7 | 10>> = {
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
				(index === 0 || index === fallbackCount - 1 ? 5 : 7) as 5 | 7 | 10,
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
			return "For construction topics, prefer initial site -> groundwork -> build structure -> finishing -> final reveal.";
		case "before_after":
			return "For before/after topics, prefer ugly or plain initial state -> key transformation beats -> satisfying final contrast.";
		case "restoration":
			return "For restoration topics, prefer damaged state -> repair detail -> renewal -> final restored object.";
		case "makeover":
			return "For makeover topics, prefer ordinary state -> upgrade beats -> polished final reveal.";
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
	prompt: string,
	visualStyle: CanonicalVisualStyle,
): PromptContinuityPack {
	if (
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover"
	) {
		return getTransformContinuityPack(
			detectTransformProfile(prompt),
			visualStyle,
		);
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
