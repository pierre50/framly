import { randomUUID } from "node:crypto";
import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLocationProfile,
	ProjectSceneContract,
	ProjectSceneDirective,
	ProjectSettingProfile,
	ProjectVideoIdentityRisk,
} from "@framly/shared";

function normalizeText(field: unknown): string | null {
	return typeof field === "string"
		? field.trim().replace(/\s+/g, " ") || null
		: null;
}

function normalizeList(field: unknown, max = 8): string[] {
	return Array.isArray(field)
		? field
				.filter((item): item is string => typeof item === "string")
				.map((item) => item.trim().replace(/\s+/g, " "))
				.filter(Boolean)
				.slice(0, max)
		: [];
}

function dedupeNormalizedList(values: string[], max = 8): string[] {
	return Array.from(
		new Map(
			values
				.map((value) => normalizeText(value))
				.filter((value): value is string => Boolean(value))
				.map((value) => [value.toLowerCase(), value]),
		).values(),
	).slice(0, max);
}

function normalizeVideoIdentityRisk(params: {
	value: unknown;
	renderIdentity: string[];
}): ProjectVideoIdentityRisk {
	if (
		params.renderIdentity[0]?.trim().toLowerCase().startsWith("pov")
	) {
		return "pov";
	}
	if (typeof params.value !== "string") return "normal";
	const normalized = params.value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim()
		.replace(/\s+/g, "_");
	return normalized === "fragile_form" || normalized === "pov"
		? normalized
		: "normal";
}

function normalizeLocation(item: unknown): ProjectLocationProfile | null {
	if (!item || typeof item !== "object") return null;
	const location = item as Record<string, unknown>;
	const label = normalizeText(location.label);
	const id = normalizeText(location.id);
	if (!label || !id) return null;
	return {
		id,
		label,
		kind: normalizeText(location.kind),
		anchorDetails: normalizeList(location.anchorDetails),
		mustKeep: normalizeList(location.mustKeep),
	};
}

function normalizeSetting(item: unknown): ProjectSettingProfile | null {
	if (!item || typeof item !== "object") return null;
	const setting = item as Record<string, unknown>;
	return {
		place: normalizeText(setting.place),
		year: normalizeText(setting.year),
		region: normalizeText(setting.region),
		culture: normalizeText(setting.culture),
		environmentType: normalizeText(setting.environmentType),
	};
}

function normalizeDirective(item: unknown): ProjectSceneDirective | null {
	if (!item || typeof item !== "object") return null;
	const directive = item as Record<string, unknown>;
	const sceneOrder =
		typeof directive.sceneOrder === "number" &&
		Number.isInteger(directive.sceneOrder) &&
		directive.sceneOrder > 0
			? directive.sceneOrder
			: null;
	if (!sceneOrder) return null;
	return {
		storyboardSceneId: normalizeText(directive.storyboardSceneId),
		sceneOrder,
		locationId: normalizeText(directive.locationId),
		focusCharacterIds: normalizeList(directive.focusCharacterIds),
		composition: normalizeText(directive.composition),
		emotionalState: normalizeText(directive.emotionalState),
		relationshipDynamic: normalizeText(directive.relationshipDynamic),
		requiredContinuity: normalizeList(directive.requiredContinuity),
		environmentalCarryover: normalizeList(directive.environmentalCarryover),
		excludedElements: normalizeList(directive.excludedElements),
		visibleConflict: normalizeText(directive.visibleConflict),
		mustReveal: normalizeText(directive.mustReveal),
		startState: normalizeText(directive.startState),
		endState: normalizeText(directive.endState),
	};
}

function normalizeSceneContract(item: unknown): ProjectSceneContract | null {
	if (!item || typeof item !== "object") return null;
	const contract = item as Record<string, unknown>;
	const sceneOrder =
		typeof contract.sceneOrder === "number" &&
		Number.isInteger(contract.sceneOrder) &&
		contract.sceneOrder > 0
			? contract.sceneOrder
			: null;
	if (!sceneOrder) return null;

	return {
		storyboardSceneId: normalizeText(contract.storyboardSceneId),
		sceneOrder,
		dramaticRole: normalizeText(contract.dramaticRole),
		focusCharacterIds: normalizeList(contract.focusCharacterIds),
		foregroundCharacterIds: normalizeList(contract.foregroundCharacterIds),
		backgroundCharacterIds: normalizeList(contract.backgroundCharacterIds),
		focusLocationId: normalizeText(contract.focusLocationId),
		visibleConflict: normalizeText(contract.visibleConflict),
		mustReveal: normalizeText(contract.mustReveal),
		mustNotInvent: normalizeList(contract.mustNotInvent),
		startState: normalizeText(contract.startState),
		endState: normalizeText(contract.endState),
	};
}

export function normalizeCharacterProfile(
	profile: unknown,
): ProjectCharacterProfile | null {
	if (!profile || typeof profile !== "object") return null;
	const value = profile as Record<string, unknown>;
	const label =
		typeof value.label === "string" ? value.label.trim().replace(/\s+/g, " ") : "";
	const role =
		typeof value.role === "string" ? value.role.trim().replace(/\s+/g, " ") : "";
	if (!label || !role) return null;

	const physicalTraits = normalizeList(value.physicalTraits);
	const wardrobe = normalizeList(value.wardrobe);
	const mustKeep = normalizeList(value.mustKeep);
	const renderIdentity = dedupeNormalizedList(
		[
			...normalizeList(value.renderIdentity),
			...mustKeep,
			...wardrobe,
			...physicalTraits,
		],
		4,
	);

	return {
		id:
			typeof value.id === "string" && value.id.trim().length > 0
				? value.id
				: randomUUID(),
		label,
		role,
		ageApprox:
			typeof value.ageApprox === "string"
				? value.ageApprox.trim().replace(/\s+/g, " ")
				: null,
		presentation:
			typeof value.presentation === "string"
				? value.presentation.trim().replace(/\s+/g, " ")
				: null,
		physicalTraits,
		wardrobe,
		renderIdentity,
		relationshipNotes: normalizeList(value.relationshipNotes),
		mustKeep,
		videoIdentityRisk: normalizeVideoIdentityRisk({
			value: value.videoIdentityRisk,
			renderIdentity,
		}),
	};
}

export function normalizeContinuityBible(
	input: unknown,
): ProjectContinuityBible | null {
	if (!input || typeof input !== "object") return null;
	const value = input as Record<string, unknown>;
	const locations = Array.isArray(value.locations)
		? value.locations
				.map((item) => normalizeLocation(item))
				.filter((item): item is ProjectLocationProfile => Boolean(item))
		: [];
	const sceneDirectives = Array.isArray(value.sceneDirectives)
		? value.sceneDirectives
				.map((item) => normalizeDirective(item))
				.filter((item): item is ProjectSceneDirective => Boolean(item))
		: [];
	const sceneContracts = Array.isArray(value.sceneContracts)
		? value.sceneContracts
				.map((item) => normalizeSceneContract(item))
				.filter((item): item is ProjectSceneContract => Boolean(item))
		: [];

	return {
		timeOfDay: normalizeText(value.timeOfDay),
		weather: normalizeText(value.weather),
		era: normalizeText(value.era),
		locationContext: normalizeText(value.locationContext),
		setting: normalizeSetting(value.setting),
		materialCulture: normalizeList(value.materialCulture, 16),
		forbiddenAnachronisms: normalizeList(value.forbiddenAnachronisms, 16),
		visualContinuityRules: normalizeList(value.visualContinuityRules),
		visualMotifs: normalizeList(value.visualMotifs),
		destructionProgression: normalizeList(value.destructionProgression),
		lightingProgression: normalizeList(value.lightingProgression),
		locations,
		sceneDirectives,
		sceneContracts,
	};
}
