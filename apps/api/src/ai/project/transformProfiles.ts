import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
} from "./decomposeRules";
import {
	getTransformContinuityPackDefinition,
	getTransformStageDefinitions,
} from "./transformProfileData";

export type TransformProfile =
	| "pool"
	| "interior_room"
	| "kitchen"
	| "bathroom"
	| "facade"
	| "outdoor"
	| "generic_build";

function normalize(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function detectTransformProfile(prompt: string): TransformProfile {
	const text = normalize(prompt);

	if (
		(text.includes("piscine") || text.includes("pool")) &&
		[
			"construction",
			"enterree",
			"in-ground",
			"terrain plat",
			"excavation",
			"terrassement",
			"chantier",
		].some((keyword) => text.includes(keyword))
	) {
		return "pool";
	}

	if (
		["cuisine", "kitchen", "ilot central", "cabinetry", "backsplash"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "kitchen";
	}

	if (
		["salle de bain", "bathroom", "douche", "vanity", "tile shower"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "bathroom";
	}

	if (
		["chambre", "room", "bedroom", "interior", "piece", "mur", "flooring"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "interior_room";
	}

	if (
		[
			"facade",
			"ravalement",
			"exterieur",
			"exterior",
			"toiture",
			"bardage",
			"enduit",
			"storefront",
			"devanture",
			"curb appeal",
		].some((keyword) => text.includes(keyword))
	) {
		return "facade";
	}

	if (
		[
			"terrasse",
			"terrace",
			"deck",
			"pergola",
			"jardin",
			"garden",
			"allee",
			"driveway",
			"cloture",
			"gazon",
			"landscaping",
		].some((keyword) => text.includes(keyword))
	) {
		return "outdoor";
	}

	return "generic_build";
}

export function getTransformContinuityPack(
	profile: TransformProfile,
	_visualStyle: CanonicalVisualStyle,
): PromptContinuityPack {
	return getTransformContinuityPackDefinition(profile);
}

function compressTransformStages(
	definitions: TransformStageDefinition[],
	sceneCount: number,
): TransformStageDefinition[] {
	const safeCount = Math.max(1, Math.min(sceneCount, definitions.length));
	if (safeCount === definitions.length) return definitions;
	if (safeCount === 4 && definitions.length >= 5) {
		const [first, second, third, fourth, fifth] = definitions;
		return [
			first,
			second,
			third,
			{
				...fifth,
				stage: `${fourth.stage}_${fifth.stage}`,
				goal: "Finishing + reveal",
				intent: "payoff",
				energy: "decisive",
				ambience: `${fourth.ambience}; ${fifth.ambience}`,
			},
		];
	}
	if (safeCount === 3 && definitions.length >= 5) {
		const [first, second, third, , fifth] = definitions;
		return [
			first,
			{
				...third,
				stage: `${second.stage}_${third.stage}`,
				goal: "Build progression",
				intent: "development",
				energy: "driven",
				ambience: `${second.ambience}; ${third.ambience}`,
			},
			fifth,
		];
	}
	return definitions.slice(0, safeCount);
}

export function resolveTransformScenePlan(
	profile: TransformProfile,
	targetDurationSeconds?: 15 | 30 | 45 | 60,
	sceneCount?: 1 | 2 | 3 | 4 | 5 | 6 | 7,
): PlannedScene[] {
	const presetDurations: Record<15 | 30 | 45 | 60, Array<5 | 7 | 10>> = {
		15: [5, 5, 5],
		30: [5, 5, 10, 10],
		45: [5, 10, 10, 10, 10],
		60: [10, 10, 10, 10, 10, 10],
	};

	const desiredCount =
		sceneCount ??
		(targetDurationSeconds
			? presetDurations[targetDurationSeconds]?.length
			: 4) ??
		4;
	const stages = compressTransformStages(
		getTransformStageDefinitions(profile),
		desiredCount,
	);
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from(
			{ length: stages.length },
			(_, index) =>
				(index === 0 || index === stages.length - 1 ? 5 : 7) as 5 | 7 | 10,
		);

	return stages.map((stage, index) => ({
		order: index + 1,
		duration: durations[index] ?? 7,
		goal: stage.goal,
		intent: stage.intent,
		energy: stage.energy,
		ambience: stage.ambience,
	}));
}
