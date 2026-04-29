import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLocationProfile,
	ProjectSceneContract,
	ProjectSceneDirective,
	ProjectVideoIdentityRisk,
	StoryboardSceneBrief,
} from "@framly/shared";

export interface ParsedBibleCharacter {
	id?: string;
	label?: string;
	role?: string;
	ageApprox?: string | null;
	presentation?: string | null;
	physicalTraits?: string[];
	wardrobe?: string[];
	renderIdentity?: string[];
	relationshipNotes?: string[];
	mustKeep?: string[];
	videoIdentityRisk?: string | null;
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
	casting?: ParsedBibleCharacter[];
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
	casting?: ParsedBibleCharacter[];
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

function dedupeNormalizedList(values: string[], max = 8): string[] {
	return Array.from(
		new Map(
			values
				.map((value) => normalizeText(value))
				.filter((value): value is string => Boolean(value))
				.map((value) => [normalizeKey(value), value]),
		).values(),
	).slice(0, max);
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
	casting: ProjectCharacterProfile[];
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
		const character = params.casting.find((entry) => entry.id === characterId);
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

function normalizeVideoIdentityRisk(params: {
	value: unknown;
	renderIdentity: string[];
}): ProjectVideoIdentityRisk {
	if (params.renderIdentity[0]?.trim().toLowerCase().startsWith("pov")) {
		return "pov";
	}
	if (typeof params.value !== "string") return "normal";
	const normalized = normalizeKey(params.value).replace(/\s+/g, "_");
	return normalized === "fragile_form" || normalized === "pov"
		? normalized
		: "normal";
}

export function normalizeCharacterProfile(
	character: ParsedBibleCharacter,
	usedIds: Set<string>,
): ProjectCharacterProfile | null {
	const label = normalizeText(character.label);
	const role = normalizeText(character.role);
	if (!label || !role) return null;

	const physicalTraits = normalizeStringList(character.physicalTraits);
	const wardrobe = normalizeStringList(character.wardrobe);
	const mustKeep = normalizeStringList(character.mustKeep);
	const renderIdentity = dedupeNormalizedList(
		[
			...normalizeStringList(character.renderIdentity),
			...mustKeep,
			...wardrobe,
			...physicalTraits,
		],
		4,
	);

	return {
		id: buildStableCharacterId({ label, role, usedIds }),
		label,
		role,
		ageApprox: normalizeText(character.ageApprox),
		presentation: normalizeText(character.presentation),
		physicalTraits,
		wardrobe,
		renderIdentity,
		relationshipNotes: normalizeStringList(character.relationshipNotes),
		mustKeep,
		videoIdentityRisk: normalizeVideoIdentityRisk({
			value: character.videoIdentityRisk,
			renderIdentity,
		}),
	};
}

function normalizeLocationProfile(
	location: NonNullable<
		NonNullable<ParsedBibleResponse["continuity"]>["locations"]
	>[number],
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
	casting: ProjectCharacterProfile[];
}): string[] {
	if (params.rawIds.length === 0 || params.casting.length === 0) return [];

	const exactIdSet = new Set(params.casting.map((character) => character.id));
	const castByNormalizedKey = new Map<string, string>();

	for (const character of params.casting) {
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
		.filter((location): location is ProjectLocationProfile =>
			Boolean(location),
		);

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
		timeOfDay: normalizedTimeOfDay === "night" ? "night" : continuity.timeOfDay,
		weather: normalizedWeather === "glacial" ? "glacial" : continuity.weather,
	};
}

export function normalizeSceneDirective(params: {
	scene: ParsedBibleScene;
	casting: ProjectCharacterProfile[];
	locationIdMap: Map<string, string>;
	fallbackLocationId?: string | null;
}): ProjectSceneDirective | null {
	const sceneOrder = params.scene.order;
	if (!Number.isInteger(sceneOrder) || !sceneOrder || sceneOrder < 1) {
		return null;
	}
	const rawLocationId = normalizeText(params.scene.locationId);
	const normalizedLocationId = rawLocationId
		? (params.locationIdMap.get(normalizeKey(rawLocationId)) ?? null)
		: (params.fallbackLocationId ?? null);

	return {
		storyboardSceneId: normalizeText(params.scene.id),
		sceneOrder,
		locationId: normalizedLocationId,
		focusCharacterIds: resolveCharacterIdsForScene({
			rawIds: normalizeStringList(params.scene.characterIds, 8),
			casting: params.casting,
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
	casting: ProjectCharacterProfile[];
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
		params.casting.flatMap((character) => buildCharacterAliases(character)),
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
	casting: ProjectCharacterProfile[];
}): string[] {
	if (params.casting.length === 0) return [];

	const sceneText = buildSceneText(params.scene);
	if (!sceneText) return [];

	return params.casting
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
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
}): ProjectSceneDirective {
	const fallbackCharacterIds = inferCharacterIdsFromSceneText({
		scene: params.scene,
		casting: params.casting,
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
			casting: params.casting,
			excludedElements: params.directive.excludedElements,
		}),
		excludedElements: sanitizeExcludedElements({
			excludedElements: params.directive.excludedElements,
			continuity: params.continuity,
			casting: params.casting,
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

function isSupportCharacter(
	characterId: string,
	casting: ProjectCharacterProfile[],
): boolean {
	const character = casting.find((entry) => entry.id === characterId);
	if (!character) return false;
	const roleText = normalizeKey(
		[character.label, character.role, ...character.relationshipNotes].join(" "),
	);
	return [
		"referee",
		"arbitre",
		"official",
		"judge",
		"host",
		"presenter",
		"interviewer",
		"reporter",
		"commentator",
		"guard",
		"driver",
		"waiter",
	].some((keyword) => roleText.includes(keyword));
}

function partitionSceneCharacters(params: {
	characterIds: string[];
	casting: ProjectCharacterProfile[];
}): {
	foregroundCharacterIds: string[];
	backgroundCharacterIds: string[];
} {
	const primary = params.characterIds.filter(
		(characterId) => !isSupportCharacter(characterId, params.casting),
	);
	const support = params.characterIds.filter((characterId) =>
		isSupportCharacter(characterId, params.casting),
	);
	const foregroundCharacterIds = [...primary, ...support].slice(0, 2);
	const foregroundSet = new Set(foregroundCharacterIds);
	const backgroundCharacterIds = params.characterIds.filter(
		(characterId) => !foregroundSet.has(characterId),
	);

	return {
		foregroundCharacterIds,
		backgroundCharacterIds,
	};
}

export function buildSceneContract(params: {
	scene: StoryboardSceneBrief;
	index: number;
	directive: ProjectSceneDirective | null;
	continuity: ProjectContinuityBible | null;
	casting: ProjectCharacterProfile[];
	sceneCount: number;
}): ProjectSceneContract {
	const focusCharacterIds = params.directive?.focusCharacterIds?.length
		? params.directive.focusCharacterIds
		: inferCharacterIdsFromSceneText({
				scene: params.scene,
				casting: params.casting,
			});
	const { foregroundCharacterIds, backgroundCharacterIds } =
		partitionSceneCharacters({
			characterIds: focusCharacterIds,
			casting: params.casting,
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
		foregroundCharacterIds,
		backgroundCharacterIds,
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
		params.storyboardScenes
			.map((scene) => normalizeText(scene.id))
			.filter(Boolean),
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
