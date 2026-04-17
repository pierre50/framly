import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLanguage,
	ProjectLocationProfile,
	ProjectSceneContract,
	ProjectSceneDirective,
	StoryboardSceneBrief,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";

export interface ParsedBibleCharacter {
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

export interface ParsedBibleScene {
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
	visibleConflict?: string | null;
	mustReveal?: string | null;
	startState?: string | null;
	endState?: string | null;
}

export interface ParsedBibleResponse {
	cast?: ParsedBibleCharacter[];
	continuity?: {
		timeOfDay?: string | null;
		weather?: string | null;
		era?: string | null;
		locationContext?: string | null;
		setting?: {
			place?: string | null;
			year?: string | null;
			region?: string | null;
			culture?: string | null;
			environmentType?: string | null;
		} | null;
		materialCulture?: string[];
		forbiddenAnachronisms?: string[];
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

export interface ParsedGlobalBibleResponse {
	cast?: ParsedBibleCharacter[];
	continuity?: ParsedBibleResponse["continuity"];
}

export interface ParsedSceneDirectiveResponse {
	scenes?: ParsedBibleScene[];
}

export function normalizeText(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const normalized = value.trim().replace(/\s+/g, " ");
	return normalized || null;
}

export function normalizeStringList(value: unknown, max = 8): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.filter((item): item is string => typeof item === "string")
		.map((item) => item.trim().replace(/\s+/g, " "))
		.filter(Boolean)
		.slice(0, max);
}

export function normalizeKey(value: string | null | undefined): string {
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

export function includesPhrase(text: string, phrase: string): boolean {
	if (!text || !phrase) return false;
	return ` ${text} `.includes(` ${normalizeKey(phrase)} `);
}

export function buildCharacterAliases(
	character: ProjectCharacterProfile,
): string[] {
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

export function buildSceneText(scene: StoryboardSceneBrief): string {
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

export function buildLocationAliases(
	location: ProjectLocationProfile,
): string[] {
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

export function applySceneCharacterExclusions(params: {
	characterIds: string[];
	cast: ProjectCharacterProfile[];
	excludedElements?: string[];
}): string[] {
	if (params.characterIds.length === 0) return [];
	const excluded = new Set(
		(params.excludedElements ?? [])
			.map((item) => normalizeKey(item))
			.filter(Boolean),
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
		slugify(params.label) ||
		slugify(params.role) ||
		`character-${params.usedIds.size + 1}`;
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

export function normalizeCharacterProfile(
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
		setting: continuity.setting
			? {
					place: normalizeText(continuity.setting.place),
					year: normalizeText(continuity.setting.year),
					region: normalizeText(continuity.setting.region),
					culture: normalizeText(continuity.setting.culture),
					environmentType: normalizeText(continuity.setting.environmentType),
				}
			: null,
		materialCulture: normalizeStringList(continuity.materialCulture, 16),
		forbiddenAnachronisms: normalizeStringList(
			continuity.forbiddenAnachronisms,
			16,
		),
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
		sceneContracts: [],
	};
}

export function sanitizeGlobalContinuity(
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
		materialCulture: dedupe(continuity.materialCulture),
		forbiddenAnachronisms: dedupe(continuity.forbiddenAnachronisms),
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
		sceneContracts: [],
		timeOfDay:
			normalizedTimeOfDay === "night" ? "night" : continuity.timeOfDay,
		weather:
			normalizedWeather === "glacial" ? "glacial" : continuity.weather,
	};
}

export function normalizeSceneDirective(params: {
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
		visibleConflict: normalizeText(params.scene.visibleConflict),
		mustReveal: normalizeText(params.scene.mustReveal),
		startState: normalizeText(params.scene.startState),
		endState: normalizeText(params.scene.endState),
	};
}

export function inferLocationIdFromScene(params: {
	scene: StoryboardSceneBrief;
	locations: ProjectLocationProfile[];
}): string | null {
	if (params.locations.length === 0) return null;
	const sceneText = buildSceneText(params.scene);
	if (!sceneText) return null;

	const directMatch =
		params.locations.find((location) =>
			buildLocationAliases(location).some((alias) =>
				includesPhrase(sceneText, alias),
			),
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

export function inferCharacterIdsFromSceneText(params: {
	scene: StoryboardSceneBrief;
	cast: ProjectCharacterProfile[];
}): string[] {
	if (params.cast.length === 0) return [];

	const sceneText = buildSceneText(params.scene);
	if (!sceneText) return [];

	return params.cast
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
}

export function finalizeSceneDirective(params: {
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
		visibleConflict: normalizeText(params.directive.visibleConflict),
		mustReveal: normalizeText(params.directive.mustReveal),
		startState: normalizeText(params.directive.startState),
		endState: normalizeText(params.directive.endState),
	};
}

function inferDramaticRole(sceneOrder: number, sceneCount: number): string {
	if (sceneOrder <= 1) return "hook";
	if (sceneOrder >= sceneCount) return "payoff";
	if (sceneOrder === 2 && sceneCount >= 4) return "setup";
	if (sceneOrder === sceneCount - 1) return "climax";
	return "development";
}

export function buildSceneContract(params: {
	scene: StoryboardSceneBrief;
	index: number;
	directive: ProjectSceneDirective | null;
	continuity: ProjectContinuityBible | null;
	cast: ProjectCharacterProfile[];
	sceneCount: number;
}): ProjectSceneContract {
	const focusCharacterIds =
		params.directive?.focusCharacterIds?.length
			? params.directive.focusCharacterIds
			: inferCharacterIdsFromSceneText({
					scene: params.scene,
					cast: params.cast,
				});
	const focusLocationId =
		params.directive?.locationId ??
		inferLocationIdFromScene({
			scene: params.scene,
			locations: params.continuity?.locations ?? [],
		});
	const mustNotInvent = Array.from(
		new Set(
			[
				...(params.scene.forbidden ?? []),
				...(params.directive?.excludedElements ?? []),
			]
				.map((item) => normalizeText(item))
				.filter((item): item is string => Boolean(item)),
		),
	);

	return {
		storyboardSceneId: params.scene.id ?? null,
		sceneOrder: params.scene.order || params.index + 1,
		dramaticRole: inferDramaticRole(params.index + 1, params.sceneCount),
		focusCharacterIds,
		focusLocationId: focusLocationId ?? null,
		visibleConflict:
			normalizeText(params.directive?.visibleConflict) ??
			normalizeText(params.scene.userBeat) ??
			normalizeText(params.scene.brief),
		mustReveal:
			normalizeText(params.directive?.mustReveal) ??
			normalizeText(params.scene.reveal) ??
			normalizeText(params.scene.visualBeat),
		mustNotInvent,
		startState:
			normalizeText(params.directive?.startState) ??
			normalizeText(params.scene.brief),
		endState:
			normalizeText(params.directive?.endState) ??
			normalizeText(params.scene.reveal) ??
			normalizeText(params.scene.visualBeat),
	};
}

export function remapSceneDirectives(params: {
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

export function findSceneDirective(params: {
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
			(directive) =>
				directive.sceneOrder === params.scene.order ||
				directive.sceneOrder === params.index + 1,
		) ?? null
	);
}

export function buildNormalizedContinuity(
	continuity: ParsedBibleResponse["continuity"],
	fallbackContinuity: ProjectContinuityBible | null,
): ProjectContinuityBible | null {
	return sanitizeGlobalContinuity(
		normalizeContinuityBible(continuity) ?? fallbackContinuity,
	);
}

// ---------------------------------------------------------------------------
// Bible prompts + fallback (merged from projectBibleFallbacks.ts)
// ---------------------------------------------------------------------------

export interface ProjectBibleResult {
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	storyboardScenes: StoryboardSceneBrief[];
}

export function buildFallbackBible(params: {
	storyboardScenes: StoryboardSceneBrief[];
}): ProjectBibleResult {
	return {
		cast: [],
		continuity: null,
		storyboardScenes: params.storyboardScenes,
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

export function buildGlobalBiblePrompt(params: {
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
    "setting": {
      "place": "short place label or null",
      "year": "short year or era marker or null",
      "region": "short region/country label or null",
      "culture": "short cultural context or null",
      "environmentType": "interior, street, harbor, rural home, etc or null"
    },
    "materialCulture": ["max 6 short cues about architecture, clothing, objects, transport, food, or surfaces"],
    "forbiddenAnachronisms": ["max 6 short things that would break the setting"],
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
- Fill setting/materialCulture/forbiddenAnachronisms only when the brief or storyboard supports them; otherwise return null/empty arrays.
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

STORYBOARD:
${sceneLines}`,
	};
}

export function buildSceneDirectivePrompt(params: {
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
      "excludedElements": ["max 4 short things that should not appear yet or anymore"],
      "visibleConflict": "short concrete tension/action inside the scene or null",
      "mustReveal": "short concrete reveal/payoff for the scene or null",
      "startState": "short visible starting state or null",
      "endState": "short visible ending state or null"
    }
  ]
}

Rules:
- Use only the provided cast ids when filling characterIds.
- Use only the provided location ids when filling locationId.
- Never leave characterIds empty if a recurring cast member is clearly present or emotionally central in the storyboard beat.
- If a scene centers on background passengers only and no recurring cast member matters, characterIds may be empty.
- Excluded elements should be concrete and scene-specific, not vague opposites like "darkness" when the story is at night.
- Prefer specific narrative exclusions such as "panic not yet visible", "lifeboat not yet present", or an absent character id/label.
- visibleConflict/mustReveal/startState/endState should describe what is visibly happening in this scene, not abstract theme words.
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
