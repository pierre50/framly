import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	buildSceneIdentityReinforcement,
	promptHasSceneCharacterCoverage,
} from "./characterPrompting";
import {
	buildContinuityContext,
	buildLocationDirectiveContext,
	buildSceneCastContext,
	buildSceneCharacterIdentityContext,
	buildSceneDirectiveContext,
	getSceneCastProfiles,
	resolvePromptSceneContext,
} from "./promptContext";

import {
	cleanFragment,
	cleanPrompt,
	dedupeClauses,
	getContextText,
	getSceneSignalFragments,
	getVisualStyleRule,
	inferActionFocus,
	inferSubjectFocus,
	matchPromptRecipe,
	normalizeNarrationText,
	type SceneIntent,
	type ScenePromptBlueprint,
	type ScenePromptInput,
} from "./scenePromptUtils";

// ─── Video-specific constants ─────────────────────────────────────────────────

export const DEFAULT_VIDEO_PROMPTS: Record<VideoVisualStyle, string> = {
	none: "Clear grounded camera move, direct reveal or observed action, one strong visual beat, preserve captured realism and instant readability",
	historical:
		"Decisive documentary-style camera move, reveal the key historical beat clearly, keep the action grounded and readable",
	science:
		"Clear explanatory camera move, reveal the mechanism in one clean visual beat, keep the action concrete and easy to understand",
	documentary:
		"Observational documentary camera move, grounded motion, one clear reveal or action inside a believable real environment",
	construction:
		"Grounded chantier camera move, one visible construction action or progression beat, keep tools, materials, and spatial change readable",
	before_after:
		"Transformation-first camera move, reveal the contrast between initial state and upgraded result in one clean satisfying beat",
	restoration:
		"Detail-focused restoration camera move, show one tactile repair or renewal action clearly, keep the material transformation readable",
	makeover:
		"Premium reveal camera move, showcase the upgrade with one clean satisfying transformation beat and polished pacing",
	what_if:
		"Hook-first camera move revealing the alternate reality immediately, fast push in or reveal shot, make the changed world obvious in seconds",
	mashup:
		"Fast readable reveal of the impossible crossover, keep one absurd contrast central and visually understandable at a glance",
	absurd:
		"Sharp comedic reveal move, escalate the absurd premise with one clear action or reaction, keep the beat instantly readable",
	body: "Immersive camera move showing one clear bodily signal or physical response, make the sensation feel direct and grounded",
	mental:
		"Subjective immersive camera move, reveal the emotional or perceptual shift through one clear visual beat without losing readability",
	pov: "First-person-feeling camera move, direct experiential reveal, keep the action visceral, immediate, and easy to follow",
	dreamcore:
		"Slow hypnotic drift through the empty space, soft parallax, floating dust or reflections, preserve the stillness while the world feels gently unreal",
	liminal:
		"Slow uneasy glide through the empty architecture, fluorescent stillness, no rush, emphasize silence and spatial disorientation",
	weirdcore:
		"Uncanny drifting shot with abrupt strange reveal, unstable framing, symbolic background motion, keep the world feeling wrong but coherent",
	analog_horror:
		"Archival-feeling camera move, surveillance or handheld unease, subtle glitch energy, reveal the threat slowly like disturbing found footage",
	archive_vhs:
		"Documentary-style camera move, recovered-tape energy, slight broadcast or VHS imperfection, reveal the scene like a real archived recording",
	ps2: "Old-game-style camera drift, simple readable move through foggy 3D space, emphasize nostalgic emptiness and uncanny level design",
	disposable_film:
		"Quick candid handheld move, flash-photo energy, raw lived-in motion, preserve imperfections and spontaneous memory feeling",
	street_interview:
		"Locked handheld vertical daytime street-interview shot, chest-up medium close-up, slight three-quarter angle, interviewer-held microphone visible near the mouth, interviewee never holds the microphone, subject stays planted and speaks naturally, realistic mouth movement, blinking, breathing, tiny head movement, subtle phone micro-shake only, no nighttime reenactment, no walking, no push-in, no dolly, no orbit, no cutaway, no rear view, no captions, no subtitles, no text overlays",
	editorial:
		"Controlled editorial camera move, intentional reveal around the subject, premium pacing, sculpt the frame like a magazine fashion film",
	readable:
		"Subtle grounded camera move around the main subject, gentle approach or hold, one clear readable action or reaction, natural environmental motion, preserve the subject identity and captured realism",
	cinematic:
		"Controlled live-action camera move, measured approach or reveal, one strong emotional beat, natural environmental motion, preserve subject identity and premium realism",
	dream:
		"Slow hypnotic camera drift, dreamlike motion, soft parallax, floating particles or fabric, subtle impossible atmosphere, preserve the main subject while the world feels gently unreal",
	surreal:
		"Uncanny camera drift through a surreal scene, strange parallax, subtle impossible transformations, symbolic background motion, preserve the main subject while the environment feels unstable and bizarre",
};

export const GENERIC_VIDEO_PROMPT_PATTERNS = [
	/\bcamera move\b/i,
	/\breveal move\b/i,
	/\bobservational (?:documentary )?camera move\b/i,
	/\bdocumentary camera move\b/i,
	/\bclear explanatory camera move\b/i,
	/\bclear readable camera move\b/i,
	/\bpremium reveal camera move\b/i,
	/\bdetail-focused restoration camera move\b/i,
	/\bgrounded chantier camera move\b/i,
	/\bcontrolled editorial camera move\b/i,
	/\bslow explanatory move revealing the next visible cause and effect\b/i,
	/\bdocumentary camera move revealing the next concrete proof or process beat\b/i,
	/\bobservational push in revealing the real-world situation clearly\b/i,
];

export const VIDEO_VISUAL_OVERLOAD_PATTERN =
	/\b(texture|textures|material|materials|color|lighting|light quality|palette|surfaces|surface|gloss|reflection|reflections|grain|composition|silhouette|styling|architecture|props|wardrobe|outfit|fabric|tile|tiles|signage|dust|debris|broken windows|water damage|peeling paint|weathered|premium composition)\b/i;

const VIDEO_INTENT_BEAT_HINTS: Partial<Record<SceneIntent, string>> = {
	hook: "land the hook in the first second with one instantly readable reveal",
	setup: "establish the space fast without wasting the beat",
	development: "carry the viewer toward the next readable development beat",
	escalation: "tighten tension through one clearer movement or approach",
	reveal: "pause just long enough for the reveal to register cleanly",
	climax: "let the move peak on the strongest reveal, not before",
	payoff: "land on the payoff and hold long enough for it to hit",
	release: "let the move exhale after the reveal without losing clarity",
};

// ─── Sanitizer ────────────────────────────────────────────────────────────────

export function sanitizeGeneratedVideoPrompt(
	prompt?: string | null,
): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	const normalized = cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();

	if (
		GENERIC_VIDEO_PROMPT_PATTERNS.some((pattern) => pattern.test(normalized))
	) {
		return null;
	}

	// Remove duplicate comma-separated clauses produced by LLM repetition
	const clauses = normalized.split(/,\s*/);
	const seen = new Set<string>();
	const deduped = clauses.filter((clause) => {
		const key = clause.trim().toLowerCase().replace(/\s+/g, " ");
		if (!key || seen.has(key)) return false;
		seen.add(key);
		return true;
	});
	return deduped.join(", ");
}

// ─── Builders ─────────────────────────────────────────────────────────────────

export function buildCinematicBeatPrompt(
	scene: ScenePromptBlueprint,
): string | null {
	const beats = dedupeClauses([
		cleanFragment(scene.shotIntent ?? ""),
		cleanFragment(scene.startingFrame ?? ""),
		scene.turningPoint ? `then ${cleanFragment(scene.turningPoint)}` : null,
		scene.endingFrame ? `ending on ${cleanFragment(scene.endingFrame)}` : null,
		scene.cameraFeel ? cleanFragment(scene.cameraFeel) : null,
		scene.dramaticFocus
			? `hold the ${cleanFragment(scene.dramaticFocus)}`
			: null,
	]).filter(Boolean);

	if (beats.length < 3) return null;

	return beats.join(", ");
}

function buildFallbackVideoPrompt(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt" | "videoPrompt"> &
		Partial<
			Pick<
				ScenePromptBlueprint,
				| "shotIntent"
				| "startingFrame"
				| "turningPoint"
				| "endingFrame"
				| "cameraFeel"
				| "dramaticFocus"
				| "intent"
				| "order"
				| "storyboardSceneId"
			>
		>,
	options?: {
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
		continuity?: ProjectContinuityBible | null;
	},
): string {
	const sceneRef = {
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId,
	};
	const directiveContext = buildSceneDirectiveContext({
		continuity: options?.continuity,
		scene: sceneRef,
	});
	const locationContext = buildLocationDirectiveContext({
		continuity: options?.continuity,
		scene: sceneRef,
	});
	const contextText = getContextText([
		scene.videoPrompt,
		scene.imagePrompt,
		normalizeNarrationText(scene.narration),
		options?.sourcePrompt,
		directiveContext,
		locationContext,
	]);
	const recipe = matchPromptRecipe(contextText);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const subjectFocus = inferSubjectFocus(contextText, options?.visualStyle);
	const actionFocus = inferActionFocus(contextText, options?.visualStyle);
	const motion = recipe?.videoMotion ?? DEFAULT_VIDEO_PROMPTS[normalizedStyle];
	const extraHint = styleRule?.positiveVideoHints?.[0];
	const beatHint =
		VIDEO_INTENT_BEAT_HINTS[
			(scene.intent?.toLowerCase() as SceneIntent | undefined) ?? "development"
		] ?? VIDEO_INTENT_BEAT_HINTS.development;

	return dedupeClauses([
		cleanFragment(scene.shotIntent ?? ""),
		cleanFragment(scene.startingFrame ?? ""),
		cleanFragment(scene.turningPoint ?? ""),
		cleanFragment(scene.endingFrame ?? ""),
		motion,
		cleanFragment(scene.cameraFeel ?? ""),
		actionFocus,
		subjectFocus !== actionFocus
			? `keep ${subjectFocus} clearly readable`
			: null,
		cleanFragment(scene.dramaticFocus ?? ""),
		beatHint,
		extraHint,
	])
		.join(", ")
		.replace(/\s+/g, " ")
		.trim();
}

function buildVideoIdentityClause(params: {
	prompt?: string | null;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<
		ScenePromptBlueprint,
		"order" | "storyboardSceneId" | "characterIds"
	>;
	sceneCharacterIds?: string[];
}): string | null {
	const characters = getSceneCastProfiles(params);
	if (characters.length === 0) return null;

	// Use coverage check to decide — promptMentionsCharacter now also matches renderIdentity
	// (the English visual description), so this correctly handles non-English character labels.
	if (
		params.prompt &&
		promptHasSceneCharacterCoverage({
			prompt: params.prompt,
			characters,
		})
	) {
		return null;
	}

	const identityContext =
		buildSceneIdentityReinforcement({
			prompt: params.prompt ?? "",
			characters,
		}) ?? buildSceneCharacterIdentityContext(params);
	if (!identityContext) return null;

	return characters.length === 1
		? `keep ${identityContext} visible throughout`
		: `keep ${identityContext} in frame`;
}

function injectIdentityEarly(prompt: string, identityClause: string | null): string {
	if (!identityClause) return prompt;
	const clauses = prompt.split(/,\s*/);
	if (clauses.length <= 1) return dedupeClauses([prompt, identityClause]).join(", ");
	const [first, ...rest] = clauses;
	return dedupeClauses([
		first?.trim() ?? "",
		identityClause,
		...rest.map((c) => c.trim()),
	]).join(", ");
}

// ─── Public exports ───────────────────────────────────────────────────────────

export function resolveVideoPrompt(
	scene: Pick<ScenePromptInput, "videoPrompt"> &
		Partial<
			Pick<
				ScenePromptBlueprint,
				| "order"
				| "storyboardSceneId"
				| "characterIds"
				| "narration"
				| "imagePrompt"
				| "transitionType"
				| "intent"
				| "shotIntent"
				| "startingFrame"
				| "turningPoint"
				| "endingFrame"
				| "cameraFeel"
				| "dramaticFocus"
			>
		>,
	options?: {
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds" | "transitionType"
		>;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const sceneWithContext = {
		...scene,
		...(sceneContext ?? {}),
	};
	const optionsWithSceneContext = {
		...options,
		scene: sceneContext ?? options?.scene,
	};
	const rawPrompt = sanitizeGeneratedVideoPrompt(scene.videoPrompt);
	if (rawPrompt) {
		const cinematicBeatPrompt = buildCinematicBeatPrompt(
			sceneWithContext as ScenePromptBlueprint,
		);
		const identityClause = buildVideoIdentityClause({
			prompt: rawPrompt,
			cast: optionsWithSceneContext?.cast,
			continuity: optionsWithSceneContext?.continuity,
			scene: sceneContext ?? undefined,
			sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
		});
		const basePrompt =
			rawPrompt.split(/\s+/).length < 18 && cinematicBeatPrompt
				? dedupeClauses([rawPrompt, cinematicBeatPrompt]).join(", ")
				: rawPrompt;
		return injectIdentityEarly(basePrompt, identityClause);
	}

	const fallbackPrompt = buildFallbackVideoPrompt(sceneWithContext, {
		visualStyle: optionsWithSceneContext?.visualStyle,
		sourcePrompt: optionsWithSceneContext?.sourcePrompt,
		continuity: optionsWithSceneContext?.continuity,
	});
	const identityClause = buildVideoIdentityClause({
		prompt: fallbackPrompt,
		cast: optionsWithSceneContext?.cast,
		continuity: optionsWithSceneContext?.continuity,
		scene: sceneContext ?? undefined,
		sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
	});
	const withIdentity = injectIdentityEarly(fallbackPrompt, identityClause);
	const intentHint =
		VIDEO_INTENT_BEAT_HINTS[
			(sceneWithContext.intent?.toLowerCase() as SceneIntent | undefined) ??
				"development"
		] ?? VIDEO_INTENT_BEAT_HINTS.development;
	return dedupeClauses([withIdentity, intentHint]).join(", ");
}

export function buildVideoPromptFromScene(
	scene: ScenePromptBlueprint,
	options?: {
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
		continuityTemplate?: string | null;
	},
): string {
	const contextText = getContextText([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		scene.motionBeat,
		scene.transitionType,
		...getSceneSignalFragments(scene.sceneSignals),
		buildLocationDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		buildSceneDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		scene.sceneKeyword,
		scene.goal,
		scene.intent,
		scene.energy,
		scene.ambience,
		scene.narration,
		buildSceneCharacterIdentityContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		}),
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		}),
		buildContinuityContext(options?.continuity),
		options?.sourcePrompt,
	]);
	const recipe = matchPromptRecipe(contextText);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const actionFocus = inferActionFocus(contextText, options?.visualStyle);
	const subjectFocus = inferSubjectFocus(contextText, options?.visualStyle);
	const cinematicBeatPrompt = buildCinematicBeatPrompt(scene);
	const motion =
		scene.motionBeat ??
		recipe?.videoMotion ??
		options?.continuityTemplate ??
		DEFAULT_VIDEO_PROMPTS[normalizedStyle];
	const intentBeatHint =
		VIDEO_INTENT_BEAT_HINTS[
			(scene.intent?.toLowerCase() as SceneIntent | undefined) ?? "development"
		];
	const cleanIntent =
		(scene.transitionType || scene.intent) &&
		!VIDEO_VISUAL_OVERLOAD_PATTERN.test(
			scene.transitionType ?? scene.intent ?? "",
		)
			? cleanFragment(scene.transitionType ?? scene.intent ?? "")
			: scene.intent && !VIDEO_VISUAL_OVERLOAD_PATTERN.test(scene.intent)
				? cleanFragment(scene.intent)
				: null;
	const cleanEnergy =
		scene.energy && !VIDEO_VISUAL_OVERLOAD_PATTERN.test(scene.energy)
			? cleanFragment(scene.energy)
			: null;
	const identityClause = buildVideoIdentityClause({
		prompt: dedupeClauses([
			motion,
			actionFocus,
			subjectFocus !== actionFocus
				? `keep ${subjectFocus} clearly readable`
				: null,
		]).join(", "),
		cast: options?.cast,
		continuity: options?.continuity,
		scene,
		sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
	});

	return dedupeClauses([
		cinematicBeatPrompt,
		motion,
		identityClause,
		actionFocus,
		subjectFocus !== actionFocus
			? `keep ${subjectFocus} clearly readable`
			: null,
		intentBeatHint,
		cleanIntent,
		cleanEnergy,
		styleRule?.positiveVideoHints?.[0],
	])
		.join(", ")
		.replace(/\s+/g, " ")
		.trim();
}
