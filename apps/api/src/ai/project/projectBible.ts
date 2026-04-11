import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLocationProfile,
	ProjectSceneDirective,
	ProjectLanguage,
	StoryboardSceneBrief,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	type TextGenerationProvider,
	generateJsonText,
} from "./decomposePrompt";

interface ProjectBibleResult {
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	storyboardScenes: StoryboardSceneBrief[];
}

interface ParsedBibleCharacter {
	id?: string;
	label?: string;
	role?: string;
	ageApprox?: string | null;
	presentation?: string | null;
	physicalTraits?: string[];
	wardrobe?: string[];
	relationshipNotes?: string[];
	mustKeep?: string[];
}

interface ParsedBibleScene {
	id?: string;
	order?: number;
	characterIds?: string[];
	locationId?: string | null;
	composition?: string | null;
	emotionalState?: string | null;
	relationshipDynamic?: string | null;
	requiredContinuity?: string[];
	environmentalCarryover?: string[];
	excludedElements?: string[];
}

interface ParsedBibleResponse {
	cast?: ParsedBibleCharacter[];
	continuity?: {
		timeOfDay?: string | null;
		weather?: string | null;
		era?: string | null;
		locationContext?: string | null;
		visualContinuityRules?: string[];
		visualMotifs?: string[];
		destructionProgression?: string[];
		lightingProgression?: string[];
		locations?: Array<{
			id?: string;
			label?: string;
			kind?: string | null;
			anchorDetails?: string[];
			mustKeep?: string[];
		}>;
	} | null;
	scenes?: ParsedBibleScene[];
}

interface ParsedGlobalBibleResponse {
	cast?: ParsedBibleCharacter[];
	continuity?: ParsedBibleResponse["continuity"];
}

interface ParsedSceneDirectiveResponse {
	scenes?: ParsedBibleScene[];
}

function extractJsonBlock(raw: string): string {
	const trimmed = raw.trim();
	const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fencedMatch?.[1]) return fencedMatch[1].trim();
	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		return trimmed.slice(firstBrace, lastBrace + 1);
	}
	return trimmed;
}

function tryParseJson<T>(raw: string | null | undefined): T | null {
	if (!raw) return null;
	try {
		return JSON.parse(extractJsonBlock(raw)) as T;
	} catch {
		return null;
	}
}

function normalizeText(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const normalized = value.trim().replace(/\s+/g, " ");
	return normalized || null;
}

function normalizeStringList(value: unknown, max = 8): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter((item): item is string => typeof item === "string")
		.map((item) => item.trim().replace(/\s+/g, " "))
		.filter(Boolean)
		.slice(0, max);
}

function normalizeKey(value: string | null | undefined): string {
	return (value ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function slugify(value: string | null | undefined): string {
	return normalizeKey(value).replace(/\s+/g, "-");
}

function includesPhrase(text: string, phrase: string): boolean {
	if (!text || !phrase) return false;
	return ` ${text} `.includes(` ${normalizeKey(phrase)} `);
}

function buildCharacterAliases(character: ProjectCharacterProfile): string[] {
	return Array.from(
		new Set(
			[
				character.id,
				character.label,
				character.role,
				...character.relationshipNotes,
				...character.mustKeep,
			]
				.map((item) => normalizeKey(item))
				.filter(Boolean),
		),
	);
}

function buildSceneText(scene: StoryboardSceneBrief): string {
	return normalizeKey(
		[
			scene.brief,
			scene.userBeat,
			scene.visualBeat,
			scene.reveal,
			...(scene.mustPreserve ?? []),
		]
			.filter(Boolean)
			.join(" "),
	);
}

function buildLocationAliases(location: ProjectLocationProfile): string[] {
	return Array.from(
		new Set(
			[
				location.id,
				location.label,
				location.kind,
				...location.anchorDetails,
				...location.mustKeep,
			]
				.map((item) => normalizeKey(item))
				.filter(Boolean),
		),
	);
}

function sceneImpliesWholeFamily(sceneText: string): boolean {
	return [
		"famille",
		"family",
		"tous ensemble",
		"whole family",
		"entire family",
	].some((phrase) => includesPhrase(sceneText, phrase));
}

function applySceneCharacterExclusions(params: {
	characterIds: string[];
	cast: ProjectCharacterProfile[];
	excludedElements?: string[];
}): string[] {
	if (params.characterIds.length === 0) return [];
	const excluded = new Set(
		(params.excludedElements ?? []).map((item) => normalizeKey(item)).filter(Boolean),
	);
	if (excluded.size === 0) return params.characterIds;

	return params.characterIds.filter((characterId) => {
		const character = params.cast.find((entry) => entry.id === characterId);
		if (!character) return true;
		const aliases = buildCharacterAliases(character);
		return !aliases.some((alias) => excluded.has(alias));
	});
}

function buildStableCharacterId(params: {
	label: string;
	role: string;
	usedIds: Set<string>;
}): string {
	const base =
		slugify(params.label) || slugify(params.role) || `character-${params.usedIds.size + 1}`;
	let candidate = base;
	let suffix = 2;
	while (params.usedIds.has(candidate)) {
		candidate = `${base}-${suffix}`;
		suffix += 1;
	}
	params.usedIds.add(candidate);
	return candidate;
}

function buildStableLocationId(params: {
	label: string;
	kind: string | null;
	usedIds: Set<string>;
}): string {
	const base =
		slugify(params.label) ||
		slugify(params.kind) ||
		`location-${params.usedIds.size + 1}`;
	let candidate = base;
	let suffix = 2;
	while (params.usedIds.has(candidate)) {
		candidate = `${base}-${suffix}`;
		suffix += 1;
	}
	params.usedIds.add(candidate);
	return candidate;
}

function normalizeCharacterProfile(
	character: ParsedBibleCharacter,
	usedIds: Set<string>,
): ProjectCharacterProfile | null {
	const label = normalizeText(character.label);
	const role = normalizeText(character.role);
	if (!label || !role) return null;

	return {
		id: buildStableCharacterId({ label, role, usedIds }),
		label,
		role,
		ageApprox: normalizeText(character.ageApprox),
		presentation: normalizeText(character.presentation),
		physicalTraits: normalizeStringList(character.physicalTraits),
		wardrobe: normalizeStringList(character.wardrobe),
		relationshipNotes: normalizeStringList(character.relationshipNotes),
		mustKeep: normalizeStringList(character.mustKeep),
	};
}

function normalizeLocationProfile(
	location: NonNullable<ParsedBibleResponse["continuity"]>["locations"][number],
	usedIds: Set<string>,
): ProjectLocationProfile | null {
	const label = normalizeText(location?.label);
	if (!label) return null;
	const kind = normalizeText(location?.kind);

	return {
		id: buildStableLocationId({ label, kind, usedIds }),
		label,
		kind,
		anchorDetails: normalizeStringList(location?.anchorDetails),
		mustKeep: normalizeStringList(location?.mustKeep),
	};
}

function resolveCharacterIdsForScene(params: {
	rawIds: string[];
	cast: ProjectCharacterProfile[];
}): string[] {
	if (params.rawIds.length === 0 || params.cast.length === 0) return [];

	const exactIdSet = new Set(params.cast.map((character) => character.id));
	const castByNormalizedKey = new Map<string, string>();

	for (const character of params.cast) {
		for (const candidate of [
			character.id,
			character.label,
			character.role,
			...character.relationshipNotes,
		]) {
			const key = normalizeKey(candidate);
			if (key && !castByNormalizedKey.has(key)) {
				castByNormalizedKey.set(key, character.id);
			}
		}
	}

	const resolved: string[] = [];
	for (const rawId of params.rawIds) {
		if (exactIdSet.has(rawId)) {
			if (!resolved.includes(rawId)) resolved.push(rawId);
			continue;
		}
		const normalized = normalizeKey(rawId);
		const matched = castByNormalizedKey.get(normalized);
		if (matched && !resolved.includes(matched)) {
			resolved.push(matched);
		}
	}

	return resolved;
}

function normalizeContinuityBible(
	continuity: ParsedBibleResponse["continuity"],
): ProjectContinuityBible | null {
	if (!continuity) return null;
	const usedLocationIds = new Set<string>();
	const locations = (continuity.locations ?? [])
		.map((location) => normalizeLocationProfile(location, usedLocationIds))
		.filter((location): location is ProjectLocationProfile => Boolean(location));

	return {
		timeOfDay: normalizeText(continuity.timeOfDay),
		weather: normalizeText(continuity.weather),
		era: normalizeText(continuity.era),
		locationContext: normalizeText(continuity.locationContext),
		visualContinuityRules: normalizeStringList(
			continuity.visualContinuityRules,
		),
		visualMotifs: normalizeStringList(continuity.visualMotifs),
		destructionProgression: normalizeStringList(
			continuity.destructionProgression,
		),
		lightingProgression: normalizeStringList(continuity.lightingProgression),
		locations,
		sceneDirectives: [],
	};
}

function sanitizeGlobalContinuity(
	continuity: ProjectContinuityBible | null,
): ProjectContinuityBible | null {
	if (!continuity) return null;

	const dedupe = (values: string[]) =>
		Array.from(
			new Map(
				values
					.map((value) => normalizeText(value))
					.filter((value): value is string => Boolean(value))
					.map((value) => [normalizeKey(value), value]),
			).values(),
		);

	const normalizedTimeOfDay = normalizeKey(continuity.timeOfDay);
	const normalizedWeather = normalizeKey(continuity.weather);

	return {
		...continuity,
		visualContinuityRules: dedupe(continuity.visualContinuityRules),
		visualMotifs: dedupe(continuity.visualMotifs),
		destructionProgression: dedupe(continuity.destructionProgression),
		lightingProgression: dedupe(continuity.lightingProgression),
		locations: continuity.locations.map((location) => ({
			...location,
			anchorDetails: dedupe(location.anchorDetails),
			mustKeep: dedupe(location.mustKeep),
		})),
		sceneDirectives: [],
		timeOfDay:
			normalizedTimeOfDay === "night" ? "night" : continuity.timeOfDay,
		weather:
			normalizedWeather === "glacial" ? "glacial" : continuity.weather,
	};
}

function normalizeSceneDirective(params: {
	scene: ParsedBibleScene;
	cast: ProjectCharacterProfile[];
	locationIdMap: Map<string, string>;
	fallbackLocationId?: string | null;
}): ProjectSceneDirective | null {
	const sceneOrder = params.scene.order;
	if (!Number.isInteger(sceneOrder) || !sceneOrder || sceneOrder < 1) {
		return null;
	}
	const rawLocationId = normalizeText(params.scene.locationId);
	const normalizedLocationId = rawLocationId
		? params.locationIdMap.get(normalizeKey(rawLocationId)) ?? null
		: (params.fallbackLocationId ?? null);

	return {
		storyboardSceneId: normalizeText(params.scene.id),
		sceneOrder,
		locationId: normalizedLocationId,
		focusCharacterIds: resolveCharacterIdsForScene({
			rawIds: normalizeStringList(params.scene.characterIds, 8),
			cast: params.cast,
		}),
		composition: normalizeText(params.scene.composition),
		emotionalState: normalizeText(params.scene.emotionalState),
		relationshipDynamic: normalizeText(params.scene.relationshipDynamic),
		requiredContinuity: normalizeStringList(params.scene.requiredContinuity),
		environmentalCarryover: normalizeStringList(
			params.scene.environmentalCarryover,
		),
		excludedElements: normalizeStringList(params.scene.excludedElements),
	};
}

function inferLocationIdFromScene(params: {
	scene: StoryboardSceneBrief;
	locations: ProjectLocationProfile[];
}): string | null {
	if (params.locations.length === 0) return null;
	const sceneText = buildSceneText(params.scene);
	if (!sceneText) return null;

	const directMatch =
		params.locations.find((location) =>
			buildLocationAliases(location).some((alias) => includesPhrase(sceneText, alias)),
		) ?? null;
	if (directMatch) return directMatch.id;

	const genericLocationHints: Record<string, string[]> = {
		interieur: ["salle", "salon", "interieur", "intérieur", "room", "hall"],
		exterieur: ["pont", "deck", "outside", "extérieur", "exterieur"],
		harbor: ["port", "harbor", "quai"],
		boat: ["boat", "canot", "lifeboat", "ship", "navire"],
	};

	for (const location of params.locations) {
		const kind = normalizeKey(location.kind);
		const hints = genericLocationHints[kind] ?? [];
		if (hints.some((hint) => includesPhrase(sceneText, hint))) {
			return location.id;
		}
	}

	return null;
}

function sanitizeExcludedElements(params: {
	excludedElements: string[];
	continuity: ProjectContinuityBible | null;
	cast: ProjectCharacterProfile[];
}): string[] {
	const continuityKeys = new Set(
		[
			params.continuity?.timeOfDay,
			params.continuity?.weather,
			params.continuity?.era,
			...(params.continuity?.visualContinuityRules ?? []),
			...(params.continuity?.visualMotifs ?? []),
		]
			.map((item) => normalizeKey(item))
			.filter(Boolean),
	);
	const castAliases = new Set(
		params.cast.flatMap((character) => buildCharacterAliases(character)),
	);
	const vagueExclusions = new Set([
		"darkness",
		"obscurite",
		"obscurité",
		"cold",
		"froid",
		"warmth",
		"chaleur",
		"safety",
		"securite",
		"sécurité",
	]);

	const deduped = Array.from(
		new Map(
			params.excludedElements
				.map((item) => normalizeText(item))
				.filter((item): item is string => Boolean(item))
				.map((item) => [normalizeKey(item), item]),
		).values(),
	);

	return deduped.filter((item) => {
		const key = normalizeKey(item);
		if (!key) return false;
		if (continuityKeys.has(key) && !castAliases.has(key)) return false;
		if (vagueExclusions.has(key) && !castAliases.has(key)) return false;
		return true;
	});
}

function finalizeSceneDirective(params: {
	directive: ProjectSceneDirective;
	scene: StoryboardSceneBrief;
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
}): ProjectSceneDirective {
	const fallbackCharacterIds = inferCharacterIdsFromSceneText({
		scene: params.scene,
		cast: params.cast,
	});
	const focusCharacterIds =
		params.directive.focusCharacterIds.length > 0
			? params.directive.focusCharacterIds
			: fallbackCharacterIds;
	const locationId =
		params.directive.locationId ??
		inferLocationIdFromScene({
			scene: params.scene,
			locations: params.continuity?.locations ?? [],
		});

	return {
		...params.directive,
		locationId,
		focusCharacterIds: applySceneCharacterExclusions({
			characterIds: focusCharacterIds,
			cast: params.cast,
			excludedElements: params.directive.excludedElements,
		}),
		excludedElements: sanitizeExcludedElements({
			excludedElements: params.directive.excludedElements,
			continuity: params.continuity,
			cast: params.cast,
		}),
		requiredContinuity: Array.from(
			new Map(
				params.directive.requiredContinuity
					.map((item) => normalizeText(item))
					.filter((item): item is string => Boolean(item))
					.map((item) => [normalizeKey(item), item]),
			).values(),
		),
		environmentalCarryover: Array.from(
			new Map(
				params.directive.environmentalCarryover
					.map((item) => normalizeText(item))
					.filter((item): item is string => Boolean(item))
					.map((item) => [normalizeKey(item), item]),
			).values(),
		),
	};
}

function remapSceneDirectives(params: {
	directives: ProjectSceneDirective[];
	storyboardScenes: StoryboardSceneBrief[];
}): ProjectSceneDirective[] {
	if (params.directives.length === 0) return [];

	const storyboardIds = new Set(
		params.storyboardScenes.map((scene) => normalizeText(scene.id)).filter(Boolean),
	);

	return params.directives.map((directive) => {
		const directId = normalizeText(directive.storyboardSceneId);
		const sceneByOrder =
			params.storyboardScenes.find(
				(scene) => scene.order === directive.sceneOrder,
			) ?? null;
		const storyboardSceneId =
			directId && storyboardIds.has(directId)
				? directId
				: (sceneByOrder?.id ?? directId ?? null);

		return {
			...directive,
			storyboardSceneId,
		};
	});
}

function findSceneDirective(params: {
	directives: ProjectSceneDirective[];
	scene: StoryboardSceneBrief;
	index: number;
}): ProjectSceneDirective | null {
	const sceneId = normalizeText(params.scene.id);
	if (sceneId) {
		const byId =
			params.directives.find(
				(directive) => normalizeText(directive.storyboardSceneId) === sceneId,
			) ?? null;
		if (byId) return byId;
	}

	return (
		params.directives.find(
			(directive) => directive.sceneOrder === params.scene.order || directive.sceneOrder === params.index + 1,
		) ?? null
	);
}

function detectTimeOfDay(text: string): string | null {
	const normalized = text.toLowerCase();
	if (
		/(soir|soirée|nuit|night|evening|dinner|crépuscule|coucher du soleil)/i.test(
			normalized,
		)
	) {
		return "night";
	}
	if (/(matin|morning|sunrise|aube)/i.test(normalized)) {
		return "morning";
	}
	if (/(après-midi|afternoon|midi)/i.test(normalized)) {
		return "afternoon";
	}
	return null;
}

function detectWeather(text: string): string | null {
	const normalized = text.toLowerCase();
	if (/(orage|storm|tempête|thunder)/i.test(normalized)) return "stormy";
	if (/(pluie|rain)/i.test(normalized)) return "rainy";
	if (/(neige|snow)/i.test(normalized)) return "snowy";
	if (/(cendre|ash|volcan|eruption)/i.test(normalized)) return "ash-filled volcanic sky";
	return null;
}

function detectEra(text: string): string | null {
	if (/(79|pompei|pompeii|vesuve|vesuvius|romain|romaine|rome)/i.test(text)) {
		return "first-century Pompeii during the Vesuvius eruption";
	}
	return null;
}

function inferFallbackLocationId(scene: StoryboardSceneBrief): string | null {
	const text = normalizeKey(scene.brief);
	if (!text) return null;
	if (/(table|diner|dine|maison|home|salle a manger|dining room)/i.test(text)) {
		return "pompeii-dining-room";
	}
	if (/(port|harbor|bateau|boat|sea|mer)/i.test(text)) {
		return "pompeii-harbor";
	}
	if (/(rue|street|dehors|outside|volcan)/i.test(text)) {
		return "pompeii-street";
	}
	return null;
}

function inferFallbackEmotionalState(scene: StoryboardSceneBrief): string | null {
	const text = normalizeKey(scene.brief);
	if (/(rit|rire|laugh|smile)/i.test(text)) return "joyful family warmth";
	if (/(inquiet|panic|panique|tremblement|explosion)/i.test(text)) {
		return "sudden fear and alarm";
	}
	if (/(adieu|separer|separation|grand mere|unable to follow)/i.test(text)) {
		return "grief under pressure";
	}
	if (/(flammes|burning|city in flames|rougeoyant)/i.test(text)) {
		return "shocked grief and survival";
	}
	return null;
}

function inferFallbackRelationshipDynamic(
	scene: StoryboardSceneBrief,
): string | null {
	const text = normalizeKey(scene.brief);
	if (/(pere|father).*(fils|son)|(fils|son).*(pere|father)/i.test(text)) {
		return "father leads and son follows into danger";
	}
	if (/(famille|family).*(table|diner|dine)/i.test(text)) {
		return "family unity before disaster";
	}
	if (/(grand mere|grandmother|adieu|separer|leave behind)/i.test(text)) {
		return "family forced to abandon a loved elder";
	}
	return null;
}

function inferFallbackEnvironmentalCarryover(
	scene: StoryboardSceneBrief,
): string[] {
	const text = normalizeKey(scene.brief);
	if (/(rit|rire|laugh|smile)/i.test(text)) return ["warm lamplight"];
	if (/(explosion|tremblement|tremor)/i.test(text)) {
		return ["tremor in the house", "rising distant threat"];
	}
	if (/(volcan|eruption|flee|fuit|neighbors)/i.test(text)) {
		return ["falling ash", "volcanic glow", "crowd panic"];
	}
	if (/(grand mere|grandmother|rue|street)/i.test(text)) {
		return ["smoke in the street", "fire starting in the city", "crowd panic"];
	}
	if (/(bateau|boat|port|harbor|flammes|burning)/i.test(text)) {
		return ["red sky", "burning skyline", "smoke over the harbor"];
	}
	return [];
}

function inferFallbackExcludedElements(
	scene: StoryboardSceneBrief,
): string[] {
	const text = normalizeKey(scene.brief);
	if (/(table|diner|dine)/i.test(text)) return ["boat", "open harbor escape"];
	if (/(explosion|tremblement|tremor)/i.test(text)) return ["boat escape"];
	if (/(volcan|eruption)/i.test(text)) return ["harbor departure"];
	if (/(grand mere|grandmother)/i.test(text)) return ["safe calm home interior"];
	return [];
}

function buildHeuristicCharacter(
	label: string,
	role: string,
	usedIds: Set<string>,
	extra: Partial<ProjectCharacterProfile> = {},
): ProjectCharacterProfile {
	return {
		id: buildStableCharacterId({ label, role, usedIds }),
		label,
		role,
		ageApprox: extra.ageApprox ?? null,
		presentation: extra.presentation ?? null,
		physicalTraits: extra.physicalTraits ?? [],
		wardrobe: extra.wardrobe ?? [],
		relationshipNotes: extra.relationshipNotes ?? [],
		mustKeep: extra.mustKeep ?? [],
	};
}

function buildFallbackBible(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
}): ProjectBibleResult {
	const { prompt, storyboardScenes } = params;
	const source = `${prompt}\n${storyboardScenes.map((scene) => scene.brief).join("\n")}`;
	const cast: ProjectCharacterProfile[] = [];
	const usedIds = new Set<string>();

	if (/(grand-m[eè]re|grandmother|grand mother)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Grand-mere", "elder family member", usedIds, {
				ageApprox: "elderly",
				presentation: "woman",
				physicalTraits: ["aged face", "frail posture"],
				wardrobe: ["simple Roman family clothing"],
				mustKeep: ["elderly grandmother", "limited mobility"],
			}),
		);
	}
	if (/(p[eè]re|father|papa)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Pere", "father", usedIds, {
				ageApprox: "adult",
				presentation: "man",
				physicalTraits: ["Roman father", "protective posture"],
				wardrobe: ["Roman tunic", "simple household clothing"],
				mustKeep: ["same father across scenes"],
			}),
		);
	}
	if (/(m[eè]re|mother|maman)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Mere", "mother", usedIds, {
				ageApprox: "adult",
				presentation: "woman",
				physicalTraits: ["Roman mother", "warm but worried expression"],
				wardrobe: ["Roman stola", "simple household clothing"],
				mustKeep: ["same mother across scenes"],
			}),
		);
	}
	if (/(petite fille|young daughter|daughter|fille)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Petite fille", "young daughter", usedIds, {
				ageApprox: "child",
				presentation: "girl",
				physicalTraits: ["small child", "recognizable youthful face"],
				wardrobe: ["simple Roman child tunic"],
				mustKeep: ["same little girl across scenes"],
			}),
		);
	}
	if (/(grand fr[eè]re|older brother|brother|fils)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Grand frere", "older brother / son", usedIds, {
				ageApprox: "teenager",
				presentation: "boy",
				physicalTraits: ["teenage boy", "same face and build across scenes"],
				wardrobe: ["simple Roman tunic"],
				mustKeep: ["same older brother across scenes"],
			}),
		);
	}

	const continuity: ProjectContinuityBible = {
		timeOfDay: detectTimeOfDay(source),
		weather: detectWeather(source),
		era: detectEra(source),
		locationContext:
			/(pompei|pompeii)/i.test(source)
				? "same Pompeii family escape during the eruption"
				: null,
		visualContinuityRules: [
			"keep the same principal characters recognizable across scenes",
			"preserve the same historical period cues across all scenes",
		],
		visualMotifs: ["family glances", "volcanic glow", "rising smoke"],
		destructionProgression: [
			"quiet dinner",
			"distant blast and tremor",
			"visible eruption and crowd panic",
			"fire and separation in the street",
			"city in flames seen from escape",
		],
		lightingProgression: [
			"warm indoor lamplight",
			"indoor lamplight disturbed by tremor",
			"night exterior with volcanic glow",
			"firelit ash-filled street",
			"red sky over the harbor and sea",
		],
		locations: [
			{
				id: "pompeii-dining-room",
				label: "Pompeii family dining room",
				kind: "interior",
				anchorDetails: ["oil lamps", "clay cups", "Roman household table"],
				mustKeep: ["same family home interior"],
			},
			{
				id: "pompeii-street",
				label: "Pompeii street outside the home",
				kind: "street",
				anchorDetails: ["stone street", "fleeing neighbors", "falling ash"],
				mustKeep: ["same district continuity"],
			},
			{
				id: "pompeii-harbor",
				label: "Pompeii harbor",
				kind: "harbor",
				anchorDetails: ["Roman boats", "burning skyline", "red sky"],
				mustKeep: ["same escape route to the sea"],
			},
		],
		sceneDirectives: [],
	};

	const lowerSource = source.toLowerCase();
	const matchCharacterIds = (scene: StoryboardSceneBrief) => {
		const sceneText = scene.brief.toLowerCase();
		return cast
			.filter((character) => {
				const role = character.role.toLowerCase();
				const label = character.label.toLowerCase();
				if (sceneText.includes(label)) return true;
				if (role.includes("father") && /(p[eè]re|father|papa)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("mother") && /(m[eè]re|mother|maman)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("grandmother") && /(grand-m[eè]re|grandmother)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("daughter") && /(petite fille|daughter|fille)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("brother") && /(grand fr[eè]re|brother|fils)/i.test(sceneText)) {
					return true;
				}
				return /(famille|family)/i.test(sceneText) && lowerSource.includes(label);
			})
			.map((character) => character.id);
	};

	return {
		cast,
		continuity: {
			...continuity,
			sceneDirectives: storyboardScenes.map((scene, index) => ({
				storyboardSceneId: scene.id ?? null,
				sceneOrder: index + 1,
				locationId: inferFallbackLocationId(scene),
				focusCharacterIds: matchCharacterIds(scene),
				composition:
					index === 0
						? "whole family grouped together in one warm frame"
						: index === storyboardScenes.length - 1
							? "surviving family grouped together facing the burning city"
							: null,
				emotionalState: inferFallbackEmotionalState(scene),
				relationshipDynamic: inferFallbackRelationshipDynamic(scene),
				requiredContinuity: index === 0 ? ["same family before the disaster"] : [],
				environmentalCarryover: inferFallbackEnvironmentalCarryover(scene),
				excludedElements: inferFallbackExcludedElements(scene),
			})),
		},
		storyboardScenes: storyboardScenes.map((scene, index) => ({
			...scene,
			characterIds: matchCharacterIds(scene),
		})),
	};
}

function formatStoryboardSceneLines(
	storyboardScenes: StoryboardSceneBrief[],
): string {
	return storyboardScenes
		.map(
			(scene, index) =>
				`- Scene ${index + 1} [id=${scene.id ?? `scene-${index + 1}`}] (${scene.duration}s): ${scene.brief.trim().replace(/\s+/g, " ")}`,
		)
		.join("\n");
}

function buildGlobalBiblePrompt(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	template: VideoTemplate;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	character: VideoCharacter;
}): { systemPrompt: string; userPrompt: string } {
	const sceneLines = formatStoryboardSceneLines(params.storyboardScenes);

	return {
		systemPrompt: `You build the global production bible for short-form video generation.
Return strict JSON only with this shape:
{
  "cast": [
    {
      "id": "stable uuid-like slug or short id",
      "label": "short visible label",
      "role": "story role",
      "ageApprox": "short phrase or null",
      "presentation": "short phrase or null",
      "physicalTraits": ["max 4 short visual traits"],
      "wardrobe": ["max 4 short wardrobe cues"],
      "relationshipNotes": ["max 4 short relationship facts"],
      "mustKeep": ["max 5 short non-negotiable continuity cues"]
    }
  ],
  "continuity": {
    "timeOfDay": "single concise phrase or null",
    "weather": "single concise phrase or null",
    "era": "single concise phrase or null",
    "locationContext": "single concise phrase or null",
    "visualContinuityRules": ["max 5 short continuity rules"],
    "visualMotifs": ["max 4 short visual motifs"],
    "destructionProgression": ["max 6 short progression beats when relevant"],
    "lightingProgression": ["max 6 short lighting progression beats when relevant"],
    "locations": [
      {
        "id": "stable short id",
        "label": "short place label",
        "kind": "interior, street, harbor, boat, etc or null",
        "anchorDetails": ["max 4 short anchor details"],
        "mustKeep": ["max 4 short continuity anchors"]
      }
    ]
  }
}

Rules:
- Detect the principal recurring characters from the prompt and storyboard.
- If the user did not describe appearance, invent grounded, concise physical continuity details that fit the story.
- Prioritize recurring human characters over one-off extras.
- Keep cast small and useful. Usually 1 to 6 characters max.
- Infer global continuity such as time of day, weather, era, and shared location context whenever the prompt strongly implies them.
- Infer persistent reusable locations when useful.
- If the story strongly implies dinner at night, keep it night unless the storyboard explicitly changes time.
- Write concise values in ${params.language === "fr" ? "French" : "English"}.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

SETTINGS:
- language=${params.language}
- template=${params.template}
- tone=${params.tone}
- visualStyle=${params.visualStyle}
- centralCharacterPreset=${params.character}

STORYBOARD:
${sceneLines}`,
	};
}

function buildSceneDirectivePrompt(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
}): { systemPrompt: string; userPrompt: string } {
	const castLines =
		params.cast.length > 0
			? params.cast
					.map(
						(character) =>
							`- ${character.id}: ${character.label} (${character.role}) | traits=${character.physicalTraits.join("; ") || "none"} | mustKeep=${character.mustKeep.join("; ") || "none"}`,
					)
					.join("\n")
			: "- none";

	const locationLines =
		params.continuity?.locations.length
			? params.continuity.locations
					.map(
						(location) =>
							`- ${location.id}: ${location.label} (${location.kind ?? "none"}) | anchors=${location.anchorDetails.join("; ") || "none"} | mustKeep=${location.mustKeep.join("; ") || "none"}`,
					)
					.join("\n")
			: "- none";

	return {
		systemPrompt: `You build only scene directives for a short-form video production bible.
Return strict JSON only with this shape:
{
  "scenes": [
    {
      "id": "exact storyboard scene id",
      "order": 1,
      "characterIds": ["cast ids that are present or emotionally central in the scene"],
      "locationId": "one location id from the provided locations, or null if none fits",
      "composition": "short staging note or null",
      "emotionalState": "short scene emotion phrase or null",
      "relationshipDynamic": "short relationship dynamic or null",
      "requiredContinuity": ["max 4 short must-carry continuity elements"],
      "environmentalCarryover": ["max 4 short environmental elements visible in scene"],
      "excludedElements": ["max 4 short things that should not appear yet or anymore"]
    }
  ]
}

Rules:
- Use only the provided cast ids when filling characterIds.
- Use only the provided location ids when filling locationId.
- Never leave characterIds empty if a recurring cast character is clearly present or emotionally central in the storyboard beat.
- If a scene centers on background passengers only and no recurring cast member matters, characterIds may be empty.
- Excluded elements should be concrete and scene-specific, not vague opposites like "darkness" when the story is at night.
- Prefer specific narrative exclusions such as "panic not yet visible", "lifeboat not yet present", or an absent character id/label.
- Write concise values in ${params.language === "fr" ? "French" : "English"}.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

GLOBAL CAST:
${castLines}

GLOBAL LOCATIONS:
${locationLines}

GLOBAL CONTINUITY:
- timeOfDay=${params.continuity?.timeOfDay ?? "none"}
- weather=${params.continuity?.weather ?? "none"}
- era=${params.continuity?.era ?? "none"}
- locationContext=${params.continuity?.locationContext ?? "none"}
- visualContinuityRules=${params.continuity?.visualContinuityRules.join("; ") || "none"}
- visualMotifs=${params.continuity?.visualMotifs.join("; ") || "none"}
- destructionProgression=${params.continuity?.destructionProgression.join("; ") || "none"}
- lightingProgression=${params.continuity?.lightingProgression.join("; ") || "none"}

STORYBOARD:
${formatStoryboardSceneLines(params.storyboardScenes)}`,
	};
}

function inferCharacterIdsFromSceneText(params: {
	scene: StoryboardSceneBrief;
	cast: ProjectCharacterProfile[];
}): string[] {
	if (params.cast.length === 0) return [];

	const sceneText = buildSceneText(params.scene);

	if (!sceneText) return [];

	const matched = params.cast
		.filter((character) => {
			const aliases = buildCharacterAliases(character);
			if (aliases.some((alias) => includesPhrase(sceneText, alias))) {
				return true;
			}

			if (sceneImpliesWholeFamily(sceneText)) {
				return true;
			}

			return false;
		})
		.map((character) => character.id);

	return matched;
}

export async function generateProjectBible(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	template: VideoTemplate;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	character: VideoCharacter;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	lowQuality?: boolean;
	traceGroupId: string;
}): Promise<ProjectBibleResult> {
	const fallback = buildFallbackBible(params);
	if (params.storyboardScenes.length === 0) {
		return fallback;
	}

	const { systemPrompt, userPrompt } = buildGlobalBiblePrompt(params);

	try {
		const raw = await generateJsonText({
			systemPrompt,
			userPrompt,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "initial",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			temperature: 0.2,
			lowQuality: params.lowQuality,
		});
		const parsed = tryParseJson<ParsedGlobalBibleResponse>(raw);
		if (!parsed) return fallback;

		const usedIds = new Set<string>();
		const cast = (parsed.cast ?? [])
			.map((character) => normalizeCharacterProfile(character, usedIds))
			.filter((character): character is ProjectCharacterProfile => Boolean(character))
			.slice(0, 8);
		const normalizedContinuity = sanitizeGlobalContinuity(
			normalizeContinuityBible(parsed.continuity) ?? fallback.continuity,
		);
		const locationIdMap = new Map<string, string>();
		for (const location of normalizedContinuity?.locations ?? []) {
			for (const candidate of [location.id, location.label, location.kind]) {
				const key = normalizeKey(candidate);
				if (key && !locationIdMap.has(key)) {
					locationIdMap.set(key, location.id);
				}
			}
		}
		const effectiveCast = cast.length > 0 ? cast : fallback.cast;
		const { systemPrompt: sceneSystemPrompt, userPrompt: sceneUserPrompt } =
			buildSceneDirectivePrompt({
				prompt: params.prompt,
				storyboardScenes: params.storyboardScenes,
				language: params.language,
				cast: effectiveCast,
				continuity: normalizedContinuity,
			});
		const rawSceneDirectives = await generateJsonText({
			systemPrompt: sceneSystemPrompt,
			userPrompt: sceneUserPrompt,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "json_retry",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			temperature: 0.2,
			lowQuality: params.lowQuality,
		});
		const parsedSceneResponse =
			tryParseJson<ParsedSceneDirectiveResponse>(rawSceneDirectives);
		const parsedSceneDirectives = (parsedSceneResponse?.scenes ?? [])
			.map((scene) =>
				normalizeSceneDirective({
					scene,
					cast: effectiveCast,
					locationIdMap,
					fallbackLocationId: inferLocationIdFromScene({
						scene:
							params.storyboardScenes.find(
								(item) =>
									item.id === normalizeText(scene.id) ||
									item.order === scene.order,
							) ?? params.storyboardScenes[(scene.order ?? 1) - 1] ?? params.storyboardScenes[0]!,
						locations: normalizedContinuity?.locations ?? [],
					}),
				}),
			)
			.filter((directive): directive is ProjectSceneDirective => Boolean(directive));
		const remappedSceneDirectives = remapSceneDirectives({
			directives: parsedSceneDirectives,
			storyboardScenes: params.storyboardScenes,
		});
		const effectiveSceneDirectives = remappedSceneDirectives.map((directive) => {
			const scene =
				params.storyboardScenes.find(
					(item) =>
						item.id === normalizeText(directive.storyboardSceneId) ||
						item.order === directive.sceneOrder,
				) ?? params.storyboardScenes[directive.sceneOrder - 1];
			return finalizeSceneDirective({
				directive,
				scene,
				cast: effectiveCast,
				continuity: normalizedContinuity,
			});
		});
		const effectiveScenes = params.storyboardScenes.map((scene, index) => {
			const directive = findSceneDirective({
				directives: effectiveSceneDirectives,
				scene,
				index,
			});
			const inferredFromText = inferCharacterIdsFromSceneText({
				scene,
				cast: effectiveCast,
			});
			const prioritized =
				directive?.focusCharacterIds?.length
					? directive.focusCharacterIds
					: inferredFromText;
			const inferred = applySceneCharacterExclusions({
				characterIds:
					prioritized.length > 0
						? prioritized
						: cast.length > 0
							? []
							: (fallback.storyboardScenes[index]?.characterIds ?? []),
				cast: effectiveCast,
				excludedElements: directive?.excludedElements,
			});

			return {
				...scene,
				characterIds: inferred,
			};
		});

		return {
			cast: effectiveCast,
			continuity: normalizedContinuity
				? {
						...normalizedContinuity,
						sceneDirectives:
							effectiveSceneDirectives.length > 0
								? effectiveSceneDirectives
								: fallback.continuity?.sceneDirectives ?? [],
					}
				: fallback.continuity,
			storyboardScenes: effectiveScenes,
		};
	} catch {
		return fallback;
	}
}
