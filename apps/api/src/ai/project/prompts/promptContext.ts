import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
} from "@framly/shared";
import {
	buildCharacterAnchorText,
	buildCharacterCanonicalFragment,
	buildCharacterPromptLine,
	getCharacterPriorityVisualCues,
} from "./characterPrompting";
import {
	includesAnySearchPhrase,
	normalizeSearchText,
	type ScenePromptBlueprint,
	type ScenePromptContext,
	type ScenePromptInput,
} from "./scenePromptUtils";

// ─── Translation tables ───────────────────────────────────────────────────────

const SCENE_DIRECTIVE_TRANSLATIONS: Array<[RegExp, string]> = [
	[/\bregardant\b/gi, "looking at"],
	[/\bface à\b/gi, "facing"],
	[/\bde dos\b/gi, "from behind"],
	[/\bdos à la caméra\b/gi, "backs to camera"],
	[/\bchoc\b/gi, "shock"],
	[/\burgence\b/gi, "urgency"],
	[/\bpanique\b/gi, "panic"],
	[/\bpeur\b/gi, "fear"],
	[/\bjoie\b/gi, "joy"],
	[/\btristesse\b/gi, "sadness"],
	[/\btension\b/gi, "tension"],
	[/\béruption\b/gi, "eruption"],
	[/\bvolcan\b/gi, "volcano"],
	[/\bVésuve\b/g, "Mount Vesuvius"],
	[/\bfumée\b/gi, "smoke"],
	[/\bcendres\b/gi, "ash"],
	[/\bpère\b/gi, "father"],
	[/\bmère\b/gi, "mother"],
	[/\bfils\b/gi, "son"],
	[/\bfille\b/gi, "daughter"],
	[/\bet\b/gi, "and"],
];

function translateDirectiveText(text: string | null): string | null {
	if (!text) return null;
	return SCENE_DIRECTIVE_TRANSLATIONS.reduce(
		(current, [pattern, replacement]) => current.replace(pattern, replacement),
		text,
	)
		.replace(/\s+/g, " ")
		.trim();
}

function translateDirectiveList(items: string[]): string[] {
	return items.map((item) => translateDirectiveText(item) ?? item);
}

// ─── Character age formatting ─────────────────────────────────────────────────

function formatCharacterAgeApprox(ageApprox?: string | null): string | null {
	const normalized = ageApprox?.trim().replace(/\s+/g, " ") ?? "";
	if (!normalized) return null;
	const match = normalized.match(
		/^(\d{1,3})(?:\s*(?:-|–|to|à)\s*(\d{1,3}))?\s*ans$/i,
	);
	if (!match) return null;

	const start = match[1];
	const end = match[2];
	return end ? `${start}-${end} yo` : `${start} yo`;
}

// ─── Scene context resolution ─────────────────────────────────────────────────

export function resolvePromptSceneContext(
	scene: ScenePromptInput,
	options?: {
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds" | "transitionType"
		>;
		sceneCharacterIds?: string[];
	},
): ScenePromptContext | null {
	const order = options?.scene?.order ?? scene.order;
	const storyboardSceneId =
		options?.scene?.storyboardSceneId ?? scene.storyboardSceneId ?? null;
	const characterIds = options?.scene?.characterIds?.length
		? options.scene.characterIds
		: options?.sceneCharacterIds?.length
			? options.sceneCharacterIds
			: scene.characterIds?.length
				? scene.characterIds
				: [];
	const transitionType =
		options?.scene?.transitionType ?? scene.transitionType ?? null;

	if (!order && !storyboardSceneId && !characterIds.length && !transitionType) {
		return null;
	}

	return {
		order,
		storyboardSceneId,
		characterIds,
		transitionType,
	};
}

// ─── casting & continuity builders ───────────────────────────────────────────────

export function findSceneDirective(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): ProjectContinuityBible["sceneDirectives"][number] | null {
	if (!params.continuity?.sceneDirectives?.length || !params.scene) return null;
	const byStoryboardId = params.scene.storyboardSceneId
		? params.continuity.sceneDirectives.find(
				(directive) =>
					directive.storyboardSceneId === params.scene?.storyboardSceneId,
			)
		: null;
	if (byStoryboardId) return byStoryboardId;
	if (!params.scene.order) return null;
	return (
		params.continuity.sceneDirectives.find(
			(directive) => directive.sceneOrder === params.scene?.order,
		) ?? null
	);
}

export function findSceneContract(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): ProjectContinuityBible["sceneContracts"][number] | null {
	if (!params.continuity?.sceneContracts?.length || !params.scene) return null;
	const byStoryboardId = params.scene.storyboardSceneId
		? params.continuity.sceneContracts.find(
				(contract) =>
					contract.storyboardSceneId === params.scene?.storyboardSceneId,
			)
		: null;
	if (byStoryboardId) return byStoryboardId;
	if (!params.scene.order) return null;
	return (
		params.continuity.sceneContracts.find(
			(contract) => contract.sceneOrder === params.scene?.order,
		) ?? null
	);
}

export function resolveSceneCharacterIds(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<
		ScenePromptBlueprint,
		"order" | "storyboardSceneId" | "characterIds"
	>;
	sceneCharacterIds?: string[];
}): string[] {
	if (!params.casting?.length) return [];
	const directive = findSceneDirective({
		continuity: params.continuity,
		scene: params.scene,
	});
	const selectedIds = directive?.focusCharacterIds?.length
		? directive.focusCharacterIds
		: params.sceneCharacterIds?.length
			? params.sceneCharacterIds
			: params.scene?.characterIds?.length
				? params.scene.characterIds
				: [];
	const exclusionKeys = new Set(
		(directive?.excludedElements ?? []).map((item) =>
			normalizeSearchText(item),
		),
	);

	return params.casting
		.filter((character) => {
			if (!selectedIds.includes(character.id)) return false;
			if (exclusionKeys.size === 0) return true;
			const aliases = [
				character.id,
				character.label,
				character.role,
				...character.relationshipNotes,
			].map((item) => normalizeSearchText(item));
			return !aliases.some((alias) => exclusionKeys.has(alias));
		})
		.map((character) => character.id)
		.slice(0, 6);
}

export function getSceneCastProfiles(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<
		ScenePromptBlueprint,
		"order" | "storyboardSceneId" | "characterIds"
	>;
	sceneCharacterIds?: string[];
}): ProjectCharacterProfile[] {
	if (!params.casting?.length) return [];
	const effectiveIds = resolveSceneCharacterIds(params);
	const selected = params.casting.filter((character) =>
		effectiveIds.includes(character.id),
	);
	const contract = findSceneContract({
		continuity: params.continuity,
		scene: params.scene,
	});
	if (!contract) return selected;

	const rank = new Map<string, number>();
	contract.foregroundCharacterIds.forEach((id, index) => {
		rank.set(id, index);
	});
	contract.backgroundCharacterIds.forEach((id, index) => {
		rank.set(id, contract.foregroundCharacterIds.length + index + 10);
	});

	return [...selected].sort((left, right) => {
		const leftRank = rank.get(left.id) ?? 1000;
		const rightRank = rank.get(right.id) ?? 1000;
		if (leftRank !== rightRank) return leftRank - rightRank;
		return effectiveIds.indexOf(left.id) - effectiveIds.indexOf(right.id);
	});
}

export function buildSceneCastContext(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<
		ScenePromptBlueprint,
		"order" | "storyboardSceneId" | "characterIds"
	>;
	sceneCharacterIds?: string[];
}): string | null {
	const selected = getSceneCastProfiles(params);
	if (!selected.length) return null;

	return selected
		.map((character) => {
			const age = formatCharacterAgeApprox(character.ageApprox);
			const cues = getCharacterPriorityVisualCues(character);
			if (age) {
				return buildCharacterPromptLine({
					...character,
					label: `${character.label} (${age})`,
					ageApprox: null,
					physicalTraits: cues,
					wardrobe: [],
					mustKeep: [],
				});
			}
			return buildCharacterAnchorText({
				...character,
				physicalTraits: cues,
				wardrobe: [],
				mustKeep: [],
			});
		})
		.join("; ");
}

export function buildSceneCharacterIdentityContext(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<
		ScenePromptBlueprint,
		"order" | "storyboardSceneId" | "characterIds"
	>;
	sceneCharacterIds?: string[];
}): string | null {
	const selected = getSceneCastProfiles(params);
	if (!selected.length) return null;

	const contract = findSceneContract({
		continuity: params.continuity,
		scene: params.scene,
	});
	return selected
		.map((character) => {
			const isForeground = contract?.foregroundCharacterIds.includes(
				character.id,
			);
			const maxCues = selected.length === 1 || isForeground ? 2 : 1;
			return buildCharacterCanonicalFragment(character, { maxCues });
		})
		.join("; ");
}

export function buildContinuityContext(
	continuity?: ProjectContinuityBible | null,
): string | null {
	if (!continuity) return null;
	// Only inject stable, scene-agnostic context here.
	// weather, visualMotifs, and visualContinuityRules are arc-level fields that
	// vary per scene — they are already injected per-scene via sceneDirectives
	// (requiredContinuity, environmentalCarryover) in buildSceneDirectiveContext.
	// Injecting them globally contaminates early peaceful scenes with chaos/fire motifs.
	return [
		continuity.timeOfDay ? `same time of day: ${continuity.timeOfDay}` : null,
		continuity.era ? `same era: ${continuity.era}` : null,
		continuity.locationContext
			? `shared context: ${continuity.locationContext}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

export function isSceneIndoors(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): boolean {
	const directive = findSceneDirective(params);
	if (!directive?.locationId || !params.continuity) return false;
	const location = params.continuity.locations.find(
		(item) => item.id === directive.locationId,
	);
	const kind = location?.kind?.toLowerCase() ?? "";
	return (
		kind === "intérieur" ||
		kind === "interieur" ||
		kind === "interior" ||
		kind === "indoor"
	);
}

export function buildLocationDirectiveContext(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): string | null {
	const directive = findSceneDirective(params);
	const location = directive?.locationId
		? params.continuity?.locations.find(
				(item) => item.id === directive.locationId,
			)
		: null;
	if (!location) return null;

	return [
		`scene location: ${location.label}`,
		location.kind ? `location kind: ${location.kind}` : null,
		location.anchorDetails.length > 0
			? `location anchors: ${location.anchorDetails.join("; ")}`
			: null,
		location.mustKeep.length > 0
			? `location must keep: ${location.mustKeep.join("; ")}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

export function buildSceneDirectiveContext(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): string | null {
	const directive = findSceneDirective(params);
	if (!directive) return null;

	return [
		directive.composition
			? `scene composition: ${translateDirectiveText(directive.composition)}`
			: null,
		directive.emotionalState
			? `scene emotional state: ${translateDirectiveText(directive.emotionalState)}`
			: null,
		directive.relationshipDynamic
			? `scene relationship dynamic: ${translateDirectiveText(directive.relationshipDynamic)}`
			: null,
		directive.requiredContinuity.length > 0
			? `required continuity: ${translateDirectiveList(directive.requiredContinuity).join("; ")}`
			: null,
		directive.environmentalCarryover.length > 0
			? `environmental carryover: ${translateDirectiveList(directive.environmentalCarryover).join("; ")}`
			: null,
		directive.excludedElements.length > 0
			? `exclude: ${translateDirectiveList(directive.excludedElements).join("; ")}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

// ─── Historical anchor ────────────────────────────────────────────────────────

export function isHistoricalTopic(text: string): boolean {
	const normalized = normalizeSearchText(text);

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
			"odoacre",
			"augustule",
		])
	);
}

export function inferHistoricalAnchor(
	text: string,
	options?: {
		indoors?: boolean;
		continuity?: ProjectContinuityBible | null;
	},
): string | null {
	if (isHistoricalTopic(text)) {
		const descriptor = [
			options?.continuity?.setting?.place,
			options?.continuity?.setting?.year,
		]
			.filter(Boolean)
			.join(", ");
		const detailScope = options?.indoors
			? "interior architecture, clothing, props, and lived-in material culture"
			: "architecture, clothing, props, urban space, and material culture";
		return descriptor
			? `Use historically grounded ${detailScope} appropriate to ${descriptor}. Avoid fantasy imagery and anachronistic styling.`
			: "Use historically grounded architecture, clothing, props, and atmosphere appropriate to the exact era. Avoid fantasy imagery and anachronistic styling.";
	}

	return null;
}
