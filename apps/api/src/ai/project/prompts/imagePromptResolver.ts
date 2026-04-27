import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type VideoCharacter,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	buildSceneIdentityReinforcement,
} from "./characterPrompting";
import {
	buildContinuityContext,
	buildSceneCharacterIdentityContext,
	getSceneCastProfiles,
	buildLocationDirectiveContext,
	buildSceneCastContext,
	buildSceneDirectiveContext,
	inferHistoricalAnchor,
	isSceneIndoors,
	resolvePromptSceneContext,
} from "./promptContext";

import {
	appendPromptSegmentIfMissing,
	cleanFragment,
	cleanPrompt,
	containsHumanReference,
	dedupeClauses,
	filterPromptClauses,
	getContextText,
	getSceneSignalFragments,
	getVisualStyleRule,
	isPromptGenericPlaceholder,
	isPromptTooThin,
	joinUniquePromptSegments,
	normalizeConceptText,
	resolveStyleString,
	type ScenePromptBlueprint,
	type ScenePromptInput,
	splitIntoClauses,
} from "./scenePromptUtils";

// ─── Image-specific constants ─────────────────────────────────────────────────

const HUMAN_SUBJECT_CLAUSE_PATTERNS = [
	/\b(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
	/\bwith\s+(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
];

const NO_CHARACTER_NEGATIVE_PROMPT =
	"No people, no person, no human figure, no swimmer, no diver, empty scene, architecture or environment as the sole focal point.";

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function shouldEnforceNoCharacterAbsence(
	visualStyle?: VideoVisualStyle,
): boolean {
	if (normalizeVideoVisualStyle(visualStyle) === "pov") return false;
	return Boolean(getVisualStyleRule(visualStyle)?.enforceNoHumans);
}

function removeHumanClauses(text?: string | null): string {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return "";

	return splitIntoClauses(cleaned)
		.filter((clause) => !containsHumanReference(clause))
		.filter((clause) => {
			// inline isMetaPromptClause to avoid circular import if extracted
			return (
				!/\bmain subject\b/i.test(clause) &&
				!/\bvertical 9:16\b/i.test(clause) &&
				!/\bkeyframe\b/i.test(clause) &&
				!/\bsingle decisive visual moment\b/i.test(clause) &&
				!/\bnegative space\b/i.test(clause) &&
				!/\breadable silhouette\b/i.test(clause) &&
				!/\blayered depth\b/i.test(clause) &&
				!/\bmobile read\b/i.test(clause) &&
				!/\bclean focal hierarchy\b/i.test(clause) &&
				!/\bgrounded visual logic\b/i.test(clause) &&
				!/\bmobile-first clarity\b/i.test(clause) &&
				!/\benvironment must visibly reflect\b/i.test(clause) &&
				!/\binclude layered depth\b/i.test(clause) &&
				!/\bkeep one dominant focal point\b/i.test(clause)
			);
		})
		.join(", ");
}

function sanitizeNoCharacterPrompt(prompt: string): string {
	let sanitized = prompt;

	for (const pattern of HUMAN_SUBJECT_CLAUSE_PATTERNS) {
		sanitized = sanitized.replace(
			pattern,
			"an empty scene with no human presence",
		);
	}

	sanitized = sanitized
		.replace(/\s+,/g, ",")
		.replace(/,\s*,+/g, ", ")
		.replace(/\s{2,}/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.trim();

	if (normalizeConceptText(sanitized).includes("no people")) {
		return sanitized;
	}

	return `${sanitized} ${NO_CHARACTER_NEGATIVE_PROMPT}`.trim();
}

// ─── Fragment & visual extraction ─────────────────────────────────────────────

function extractVisualFragments(
	subject: string,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string[] {
	const context = normalizeConceptText(
		[options?.sourcePrompt, subject].filter(Boolean).join(" "),
	);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const fragments: string[] = [];
	const isAtmosphericEmptyStyle =
		normalizedStyle === "dreamcore" ||
		normalizedStyle === "liminal" ||
		normalizedStyle === "weirdcore";
	const isConstructionContext =
		normalizedStyle === "construction" ||
		(styleRule?.contextKeywords?.some((kw) => context.includes(kw)) ?? false);

	if (
		["piscine", "pool", "swimming pool", "natation"].some((kw) =>
			context.includes(kw),
		)
	) {
		fragments.push(
			isConstructionContext
				? "a residential backyard construction site with marked soil, excavation lines, rebar, concrete forms, and a future in-ground pool taking shape"
				: "an empty indoor swimming pool with faded turquoise tiles and stainless steel rails",
		);
	}

	if (
		["escalier", "stair", "stairs", "ladder"].some((kw) => context.includes(kw))
	) {
		if (
			!isConstructionContext &&
			(normalizedStyle === "dreamcore" ||
				normalizedStyle === "liminal" ||
				normalizedStyle === "weirdcore")
		) {
			fragments.push(
				"an impossible staircase folding back into itself above the waterline",
			);
		}
	}

	if (
		[
			/\bdreamcore\b/i,
			/\bdream\b/i,
			/\breve\b/i,
			/\bonir(?:ique)?\b/i,
			/\boneir(?:ic)?\b/i,
		].some((p) => p.test(context))
	) {
		fragments.push("dreamcore atmosphere, soft haze, slightly unreal geometry");
	}

	if (
		isAtmosphericEmptyStyle &&
		[
			/\bliminal\b/i,
			/\bempty\b/i,
			/\babandon(?:ed)?\b/i,
			/\bvacant\b/i,
			/\bvide\b/i,
		].some((p) => p.test(context))
	) {
		fragments.push(
			"liminal emptiness, abandoned leisure-center stillness, echoing silence",
		);
	}

	if (
		isAtmosphericEmptyStyle &&
		["eau", "water", "immobile", "calm", "calme", "still"].some((kw) =>
			context.includes(kw),
		)
	) {
		fragments.push(
			"mirror-still water with faint reflections and almost no ripple",
		);
	}

	if (
		[
			"lumiere douce",
			"soft light",
			"sunlight",
			"soleil",
			"voile",
			"veiled",
			"diffuse",
		].some((kw) => context.includes(kw))
	) {
		fragments.push(
			"soft diffused daylight filtering through frosted skylights",
		);
	}

	if (
		["saturation", "ecrasant", "washed", "bleached"].some((kw) =>
			context.includes(kw),
		)
	) {
		fragments.push("washed pastel colors and slightly overexposed highlights");
	}

	if (
		["durable", "lingering", "lasting", "dream lasts"].some((kw) =>
			context.includes(kw),
		)
	) {
		fragments.push(
			"a suspended sense of time that feels like the dream never ends",
		);
	}

	fragments.push(...(styleRule?.positiveImageHints ?? []));

	if (options?.prohibitHumanPresence) {
		fragments.push(
			"no people, no figure, no swimmer, architecture as the only focus",
		);
	}

	return fragments;
}

// ─── Core image builders ──────────────────────────────────────────────────────

function buildNaturalImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string {
	const contextText = getContextText([
		options?.sourcePrompt,
		subject,
		extraContext,
	]);
	const cleanedSubject = cleanFragment(subject);
	const baseSubject = character
		? `a decisive frozen moment featuring ${character}, tied to ${cleanedSubject}`
		: cleanedSubject;
	const fragments = dedupeClauses([
		baseSubject,
		...filterPromptClauses(
			extractVisualFragments(contextText || cleanedSubject, {
				sourcePrompt: options?.sourcePrompt,
				visualStyle: options?.visualStyle,
				prohibitHumanPresence: options?.prohibitHumanPresence,
			}),
		),
		...filterPromptClauses(
			splitIntoClauses(extraContext ?? "")
				.filter((clause) => !/\bmain subject\b/i.test(clause))
				.map(cleanFragment),
		),
		style,
	]);

	return fragments.join(", ");
}

function buildDetailedImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		prohibitHumanPresence?: boolean;
		visualStyle?: VideoVisualStyle;
	},
): string {
	return buildNaturalImagePrompt(
		subject,
		style,
		character,
		extraContext,
		options,
	);
}

export function sanitizeGeneratedImagePrompt(
	prompt?: string | null,
	options?: {
		visualStyle?: VideoVisualStyle;
		enforceNoCharacter?: boolean;
		continuity?: ProjectContinuityBible | null;
		sourcePrompt?: string | null;
	},
): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	let clauses = filterPromptClauses(
		splitIntoClauses(cleaned).map(cleanFragment),
	).filter(Boolean);

	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);

	if (styleRule?.negativeImagePatterns?.length) {
		clauses = clauses.filter(
			(clause) =>
				!styleRule.negativeImagePatterns?.some((pattern) =>
					pattern.test(clause),
				),
		);
	}

	if (!options?.enforceNoCharacter) {
		clauses = clauses.filter(
			(clause) =>
				!normalizeConceptText(clause).includes("no people") &&
				!normalizeConceptText(clause).includes("no person") &&
				!normalizeConceptText(clause).includes("no human figure") &&
				!normalizeConceptText(clause).includes("empty scene"),
		);
	}

	if (!clauses.length) return null;

	return dedupeClauses(clauses).join(", ");
}

// ─── Context enrichment ───────────────────────────────────────────────────────

function enrichImagePrompt(
	prompt: string,
	options?: {
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds"
		>;
		sceneCharacterIds?: string[];
		sourcePrompt?: string | null;
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
	},
): string {
	const sceneContext = resolvePromptSceneContext(options?.scene ?? {}, options);
	const contextText = [options?.sourcePrompt, prompt].filter(Boolean).join(" ");
	const selectedCharacters = getSceneCastProfiles({
		cast: options?.cast,
		continuity: options?.continuity,
		scene: sceneContext ?? undefined,
		sceneCharacterIds: options?.sceneCharacterIds,
	});
	const castConstraint = buildSceneCastContext({
		cast: options?.cast,
		continuity: options?.continuity,
		scene: sceneContext ?? undefined,
		sceneCharacterIds: options?.sceneCharacterIds,
	});
	const canonicalIdentityContext = buildSceneCharacterIdentityContext({
		cast: options?.cast,
		continuity: options?.continuity,
		scene: sceneContext ?? undefined,
		sceneCharacterIds: options?.sceneCharacterIds,
	});
	const identityReinforcement = buildSceneIdentityReinforcement({
		prompt,
		characters: selectedCharacters,
	});
	const historicalAnchor = inferHistoricalAnchor(contextText, {
		indoors: isSceneIndoors({
			continuity: options?.continuity,
			scene: sceneContext ?? undefined,
		}),
		continuity: options?.continuity,
	});
	const continuityContext = buildContinuityContext(options?.continuity);
	const sceneDirectiveContext = buildSceneDirectiveContext({
		continuity: options?.continuity,
		scene: sceneContext ?? undefined,
	});
	const style = resolveStyleString(options);

	// Dedup before clause-level dedup so embedded repetitions from the LLM are caught even when
	// the subcategoryInstruction is a substring of what the LLM already wrote.
	const visualCore = [prompt, style, historicalAnchor]
		.filter(Boolean)
		.join(", ");
	const dedupedCore = dedupeClauses(splitIntoClauses(visualCore)).join(", ");
	// Merge character label + identity into one clause to avoid the pattern:
	// "visible recurring characters: X, X: detail1, detail2" (X repeated twice).
	// If identityReinforcement already starts with the canonical label, emit it directly
	// under "visible recurring characters:" rather than appending both separately.
	const characterClause = (() => {
		if (!canonicalIdentityContext) return castConstraint ?? null;
		const label = `visible recurring characters: ${canonicalIdentityContext}`;
		if (identityReinforcement?.startsWith(canonicalIdentityContext)) {
			return `visible recurring characters: ${identityReinforcement}`;
		}
		return identityReinforcement
			? joinUniquePromptSegments([label, `character continuity: ${identityReinforcement}`], ", ")
			: label;
	})();

	const enriched = joinUniquePromptSegments(
		[
			dedupedCore,
			appendPromptSegmentIfMissing(dedupedCore, characterClause),
			appendPromptSegmentIfMissing(dedupedCore, continuityContext),
			appendPromptSegmentIfMissing(dedupedCore, sceneDirectiveContext),
		],
		", ",
	);
	return capImagePrompt(enriched);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function capImagePrompt(text: string): string {
	if (text.length <= 600) return text;
	const segments = text.split(/,\s*/);
	let trimmed = "";
	for (const seg of segments) {
		const candidate = trimmed ? `${trimmed}, ${seg}` : seg;
		if (candidate.length > 600) break;
		trimmed = candidate;
	}
	return trimmed || text.slice(0, 600);
}

// ─── No-character image builders ─────────────────────────────────────────────

function buildNoCharacterSubject(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		sourcePrompt?: string | null;
	},
): string {
	const candidates = [
		removeHumanClauses(scene.narration),
		removeHumanClauses(options?.sourcePrompt),
		removeHumanClauses(scene.imagePrompt),
	].filter((candidate) => candidate.split(/\s+/).length >= 5);

	return (
		candidates[0] ??
		"an empty architectural environment with surreal depth and no human presence"
	);
}

function buildNoCharacterImagePrompt(
	scene: Pick<
		ScenePromptInput,
		"order" | "storyboardSceneId" | "characterIds" | "narration" | "imagePrompt"
	>,
	options?: {
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds"
		>;
		sceneCharacterIds?: string[];
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const style = resolveStyleString(options);
	const subject = buildNoCharacterSubject(scene, {
		sourcePrompt: options?.sourcePrompt,
	});
	const originalImagePrompt = cleanPrompt(scene.imagePrompt);
	const preservedContext =
		originalImagePrompt &&
		!isPromptGenericPlaceholder(originalImagePrompt) &&
		!isPromptTooThin(originalImagePrompt)
			? removeHumanClauses(originalImagePrompt)
			: "";
	const historicalAnchor = inferHistoricalAnchor(
		[options?.sourcePrompt, scene.narration].filter(Boolean).join(" "),
		{
			indoors: isSceneIndoors({
				continuity: options?.continuity,
				scene: sceneContext ?? undefined,
			}),
			continuity: options?.continuity,
		},
	);
	const extraContext = joinUniquePromptSegments([
		preservedContext && preservedContext !== subject ? preservedContext : null,
		historicalAnchor,
	]);

	return buildDetailedImagePrompt(subject, style, null, extraContext, {
		sourcePrompt: options?.sourcePrompt,
		visualStyle: options?.visualStyle,
		prohibitHumanPresence: true,
	});
}

// ─── Fallback image builder ───────────────────────────────────────────────────

function buildFallbackImagePrompt(
	narration?: string | null,
	options?: {
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds"
		>;
		sceneCharacterIds?: string[];
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(options?.scene ?? {}, options);
	const subject =
		cleanPrompt(narration) ??
		cleanPrompt(options?.sourcePrompt) ??
		"the central subject";
	const style = resolveStyleString(options);
	const character =
		buildSceneCharacterIdentityContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene: sceneContext ?? undefined,
			sceneCharacterIds: options?.sceneCharacterIds,
		}) ??
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene: sceneContext ?? undefined,
			sceneCharacterIds: options?.sceneCharacterIds,
		});
	const extraContext = inferHistoricalAnchor(
		[options?.sourcePrompt, narration].filter(Boolean).join(" "),
		{
			indoors: isSceneIndoors({
				continuity: options?.continuity,
				scene: sceneContext ?? undefined,
			}),
			continuity: options?.continuity,
		},
	);
	return buildDetailedImagePrompt(
		subject,
		style,
		character,
		joinUniquePromptSegments([
			extraContext,
			buildContinuityContext(options?.continuity),
		]),
		{
			sourcePrompt: options?.sourcePrompt,
			visualStyle: options?.visualStyle,
			prohibitHumanPresence:
				options?.character === "none" &&
				shouldEnforceNoCharacterAbsence(options?.visualStyle),
		},
	);
}

// ─── Public exports ───────────────────────────────────────────────────────────

export function resolveImagePrompt(
	scene: Pick<
		ScenePromptInput,
		| "order"
		| "storyboardSceneId"
		| "characterIds"
		| "narration"
		| "imagePrompt"
		| "transitionType"
		| "imagePromptReady"
	>,
	options?: {
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds"
		>;
		sceneCharacterIds?: string[];
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const optionsWithSceneContext = {
		...options,
		scene: sceneContext ?? options?.scene,
	};
	const sceneCharacterIds =
		optionsWithSceneContext.sceneCharacterIds ??
		sceneContext?.characterIds ??
		scene.characterIds ??
		[];
	const enforceNoCharacter =
		sceneCharacterIds.length === 0 &&
		optionsWithSceneContext?.character === "none" &&
		shouldEnforceNoCharacterAbsence(optionsWithSceneContext?.visualStyle);
	const cleanedPrompt = sanitizeGeneratedImagePrompt(scene.imagePrompt, {
		visualStyle: optionsWithSceneContext?.visualStyle,
		enforceNoCharacter,
	});

	// Prompt was generated by mediaPromptWriter — keep its scene phrasing, but always
	// re-compose visible character identity through the backend when cast is present.
	if (scene.imagePromptReady && cleanedPrompt) {
		const selectedCharacters = getSceneCastProfiles({
			cast: optionsWithSceneContext?.cast,
			continuity: optionsWithSceneContext?.continuity,
			scene: sceneContext ?? undefined,
			sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
		});
		const promptWithCoverage =
			selectedCharacters.length > 0
				? enrichImagePrompt(cleanedPrompt, optionsWithSceneContext)
				: cleanedPrompt;
		const safe =
			enforceNoCharacter && containsHumanReference(promptWithCoverage)
				? sanitizeNoCharacterPrompt(promptWithCoverage)
				: promptWithCoverage;
		return capImagePrompt(safe);
	}

	if (!cleanedPrompt) {
		const fallbackPrompt = buildFallbackImagePrompt(
			scene.narration,
			optionsWithSceneContext,
		);
		const nextPrompt = enforceNoCharacter
			? sanitizeNoCharacterPrompt(fallbackPrompt)
			: fallbackPrompt;
		return nextPrompt;
	}

	if (enforceNoCharacter && containsHumanReference(cleanedPrompt)) {
		return buildNoCharacterImagePrompt(scene, options);
	}

	if (
		isPromptTooThin(cleanedPrompt) ||
		isPromptGenericPlaceholder(cleanedPrompt)
	) {
		if (!isPromptGenericPlaceholder(cleanedPrompt)) {
			const leanPrompt = joinUniquePromptSegments(
				[cleanedPrompt, resolveStyleString(optionsWithSceneContext)],
				", ",
			);
			const enrichedPrompt = enrichImagePrompt(
				leanPrompt,
				optionsWithSceneContext,
			);
			const nextPrompt = enforceNoCharacter
				? sanitizeNoCharacterPrompt(enrichedPrompt)
				: enrichedPrompt;
			return nextPrompt;
		}

		const style = resolveStyleString(optionsWithSceneContext);
		const character =
			buildSceneCharacterIdentityContext({
				cast: optionsWithSceneContext?.cast,
				continuity: optionsWithSceneContext?.continuity,
				scene: sceneContext ?? undefined,
				sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
			}) ??
			buildSceneCastContext({
				cast: optionsWithSceneContext?.cast,
				continuity: optionsWithSceneContext?.continuity,
				scene: sceneContext ?? undefined,
				sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
			});
		const narration =
			cleanPrompt(scene.narration) ??
			cleanPrompt(optionsWithSceneContext?.sourcePrompt) ??
			cleanedPrompt;
		const extraContext = inferHistoricalAnchor(
			[optionsWithSceneContext?.sourcePrompt, narration]
				.filter(Boolean)
				.join(" "),
			{
				indoors: isSceneIndoors({
					continuity: optionsWithSceneContext?.continuity,
					scene: sceneContext ?? undefined,
				}),
				continuity: optionsWithSceneContext?.continuity,
			},
		);

		const detailedPrompt = buildDetailedImagePrompt(
			narration,
			style,
			character,
			joinUniquePromptSegments([
				extraContext,
				buildContinuityContext(optionsWithSceneContext?.continuity),
			]),
			{
				sourcePrompt: optionsWithSceneContext?.sourcePrompt,
				visualStyle: optionsWithSceneContext?.visualStyle,
				prohibitHumanPresence: enforceNoCharacter,
			},
		);
		const nextPrompt = enforceNoCharacter
			? sanitizeNoCharacterPrompt(detailedPrompt)
			: detailedPrompt;
		return nextPrompt;
	}

	const enrichedPrompt = enrichImagePrompt(
		cleanedPrompt,
		optionsWithSceneContext,
	);
	const nextPrompt = enforceNoCharacter
		? sanitizeNoCharacterPrompt(enrichedPrompt)
		: enrichedPrompt;
	return nextPrompt;
}

export function buildImagePromptFromScene(
	scene: ScenePromptBlueprint,
	options?: {
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const enforceNoCharacter =
		options?.character === "none" &&
		shouldEnforceNoCharacterAbsence(options?.visualStyle);
	const subject = joinUniquePromptSegments([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		...getSceneSignalFragments(scene.sceneSignals),
		scene.sceneKeyword,
		scene.goal,
		scene.ambience,
		scene.narration,
	]);

	if (enforceNoCharacter) {
		return buildNoCharacterImagePrompt(
			{
				narration: joinUniquePromptSegments([
					scene.narration,
					scene.goal,
					scene.intent,
					scene.energy,
					scene.ambience,
				]),
				imagePrompt: subject,
			},
			options,
		);
	}

	const style = resolveStyleString(options);
	const character =
		buildSceneCharacterIdentityContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		}) ??
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		});
	const extraContext = joinUniquePromptSegments([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		...getSceneSignalFragments(scene.sceneSignals),
		buildLocationDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		buildSceneDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		scene.intent,
		scene.energy,
		scene.ambience,
		inferHistoricalAnchor(
			[options?.sourcePrompt, scene.narration, scene.goal, scene.sceneKeyword]
				.filter(Boolean)
				.join(" "),
			{
				indoors: isSceneIndoors({ continuity: options?.continuity, scene }),
				continuity: options?.continuity,
			},
		),
		buildContinuityContext(options?.continuity),
	]);

	const prompt = buildDetailedImagePrompt(
		subject ||
			scene.narration ||
			options?.sourcePrompt ||
			"the central subject",
		style,
		character,
		extraContext,
		{
			sourcePrompt: joinUniquePromptSegments([
				options?.sourcePrompt,
				scene.locationAnchor,
				scene.visualSubject,
				scene.goal,
				scene.intent,
				scene.energy,
				scene.ambience,
			]),
			visualStyle: options?.visualStyle,
			prohibitHumanPresence: false,
		},
	);

	return enrichImagePrompt(prompt, {
		...options,
		scene,
	});
}
