import { randomUUID } from "node:crypto";
import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLocationProfile,
	ProjectSceneDirective,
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
		physicalTraits: normalizeList(value.physicalTraits),
		wardrobe: normalizeList(value.wardrobe),
		relationshipNotes: normalizeList(value.relationshipNotes),
		mustKeep: normalizeList(value.mustKeep),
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

	return {
		timeOfDay: normalizeText(value.timeOfDay),
		weather: normalizeText(value.weather),
		era: normalizeText(value.era),
		locationContext: normalizeText(value.locationContext),
		visualContinuityRules: normalizeList(value.visualContinuityRules),
		visualMotifs: normalizeList(value.visualMotifs),
		destructionProgression: normalizeList(value.destructionProgression),
		lightingProgression: normalizeList(value.lightingProgression),
		locations,
		sceneDirectives,
	};
}
