import {
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
	type VideoAudioMode,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
	normalizeVideoVisualStyle,
} from "@framly/shared";
import {
	AUDIO_MODE_INSTRUCTION,
	buildCtaNarrationRule,
	buildScene1HookRule,
	buildStyleSpecificNarrationRules,
	GLOBAL_NARRATION_RULES,
	INTENT_NARRATION_EXAMPLES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	SCENE_CONTINUITY_RULES,
} from "../rules/scriptRules";
import {
	buildNarrationDeliveryInstruction,
	buildNarrationLengthInstruction,
	buildStreetInterviewSpeechInstruction,
	buildToneSpecificNarrationRules,
	buildVlogSpeechInstruction,
} from "../writing/scriptPrompt";
import {
	getCharacterPriorityVisualCues,
	promptHasSceneCharacterCoverage,
	promptMentionsCharacter,
} from "../../prompts/characterPrompting";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import {
	buildBriefAnalysisDirectionInstruction,
	isStreetInterviewBrief,
	isVlogBrief,
} from "../rules/briefProductionRules";
import {
	buildCameraSceneHints,
	resolveMediaCameraMode,
} from "../rules/media/camera";
import { buildMediaPromptRuleBlock } from "../rules/media";
import { normalizeMediaPrompt, tryParseJson } from "../utils/helpers";
import type { SceneBlueprint } from "../quality/sceneQuality";

// ─── Character token resolution ────────────────────────────────────────────────

const CHARACTER_TOKEN_RE = /CHARACTER\[([^\]]+)\]/g;
const NON_STANDARD_CHARACTER_RE =
	/\b(anthropomorphic|animal|tiger|lion|bear|wolf|fox|cat|dog|horse|shark|dinosaur|dragon|creature|monster|alien|robot|android|cyborg|giant|tiny|miniature|hybrid|mutant|mascot|puppet|skeleton|statue|pov)\b/i;
const DURATION_MIN_CLAUSES: Partial<Record<number, number>> = {
	3: 3,
	5: 5,
	7: 7,
	10: 9,
};
function buildVisualBaselineForStyle(
	visualStyle: VideoVisualStyle,
	aestheticStyle?: VideoVisualStyle | null,
): string {
	// When the brief analysis detected a separate aesthetic (e.g. street_interview brief
	// with dreamcore rendering), use that aesthetic for the visual baseline instead of
	// the format-grammar visualStyle.
	if (aestheticStyle && aestheticStyle !== "none") {
		return buildVisualBaselineForStyle(aestheticStyle);
	}
	switch (normalizeVideoVisualStyle(visualStyle)) {
		case "analog_horror":
			return [
				"The image should feel like degraded found-footage — lo-fi, corrupted, eerily real.",
				"Favor VHS scan lines, low contrast, washed colors, and grain over cinematic sharpness.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "archive_vhs":
			return [
				"The image should feel like a lo-fi VHS recording — tape artifacts, blurred edges, muted palette.",
				"Favor analog degradation, tracking errors, and period-appropriate color bleed over digital sharpness.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "ps2":
			return [
				"The image should feel like a lo-fi PS2-era 3D render — low polygon, flat lighting, early CGI texture.",
				"Favor low-resolution geometry, muddy textures, and early-2000s 3D aesthetics over photorealism.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "disposable_film":
			return [
				"The image should feel like a disposable camera snapshot — grain, harsh flash, low saturation, slightly off-exposure.",
				"Favor casual framing, chemical grain, and authentic disposable camera color shift over polished photography.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "dreamcore":
			return [
				"The image should feel like a washed-out nostalgic dream — soft focus, muted warm-pastel palette, memory-like haziness.",
				"Favor overexposed softness, dream-logic spatial arrangements, and nostalgic domestic or suburban textures.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "liminal":
			return [
				"The image should feel like an uncanny empty space — fluorescent light, abandoned interiors, wrong scale, eerie stillness.",
				"Favor institutional or transitional spaces (hallways, parking lots, pools, malls) devoid of people at off-hours.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "weirdcore":
			return [
				"The image should feel like saturated internet-era wrongness — hyperreal but distorted, bright colors that feel off.",
				"Favor dreamlike visual paradoxes, unsettling scale errors, and surreal domestic or digital horror texture.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		case "absurd":
			return [
				"The image should feel absurdist and surreal — exaggerated, visually comedic, impossible but tangible.",
				"Favor physical comedy scale distortions, visual punchlines, and hyperreal absurdist scenarios over grounded realism.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
		default:
			return [
				"Prefer hyperreal captured realism over cinematic polish.",
				"The image should feel captured in the real world, not staged like a film still.",
				"Favor neutral or natural light, believable smartphone-style color, real material texture, ordinary exposure, and lived-in imperfections.",
				"Let the briefAnalysis production contract decide format-specific style rules.",
			].join("\n- ");
	}
}

function buildPromptWriterRole(
	isVlog: boolean,
	isStreetInterview: boolean,
	visualStyle: VideoVisualStyle,
): string {
	if (isStreetInterview) return "raw street-interview smartphone prompt writer";
	if (isVlog) return "real vertical phone-vlog prompt writer";
	switch (normalizeVideoVisualStyle(visualStyle)) {
		case "analog_horror":
			return "lo-fi found-footage horror frame writer";
		case "archive_vhs":
			return "lo-fi VHS archive footage frame writer";
		case "ps2":
			return "lo-fi PS2-era CGI render frame writer";
		case "disposable_film":
			return "disposable film snapshot frame writer";
		case "dreamcore":
			return "dreamcore nostalgic soft-image frame writer";
		case "liminal":
			return "liminal uncanny space frame writer";
		case "weirdcore":
			return "weirdcore internet-horror frame writer";
		case "absurd":
			return "absurdist surreal image frame writer";
		case "what_if":
		case "mashup":
			return "hyperreal impossible-scenario frame writer";
		default:
			return "hyperreal image prompt writer";
	}
}

function validateClauseCount(
	videoPrompt: string,
	duration: number,
): string | null {
	const clauseCount = videoPrompt.split(",").length;
	const minClauses = DURATION_MIN_CLAUSES[duration] ?? 5;
	return clauseCount < minClauses
		? `videoPrompt clause undercount: ${clauseCount}/${minClauses} for ${duration}s — renderer will freeze last frame`
		: null;
}

function validateImagePromptWordCount(
	imagePrompt: string,
	sceneOrder: number,
	traceGroupId: string,
): void {
	const wordCount = imagePrompt.trim().split(/\s+/).length;
	if (wordCount > 75) {
		console.warn(
			`[mediaPromptWriter] scene ${sceneOrder} ${traceGroupId}: imagePrompt ${wordCount} words exceeds 75-word hard max — backend suffix will be truncated`,
		);
	}
}

function validateVideoPromptClause1(
	videoPrompt: string,
	sceneOrder: number,
	traceGroupId: string,
): void {
	const clause1 = videoPrompt.split(",")[0]?.trim() ?? "";
	if (/CHARACTER\[[^\]]+\]/.test(clause1)) {
		console.warn(
			`[mediaPromptWriter] scene ${sceneOrder} ${traceGroupId}: videoPrompt clause 1 has CHARACTER token — camera register clause should be pure camera grammar`,
		);
	}
}

// A POV-only character's renderIdentity[0] starts with "POV" — only a hand/gear is visible.
// Using the character label as the subject ("Plongeur, POV diver... grips the boat") produces
// broken grammar once all cues are injected; use the hand/gear cue as the anchor instead.
function isPovOnlyCharacter(character: ProjectCharacterProfile): boolean {
	return (
		character.renderIdentity[0]?.trim().toLowerCase().startsWith("pov") ?? false
	);
}

function buildResolvedCharacterDescription(
	character: ProjectCharacterProfile,
	options?: {
		compact?: boolean;
		isVlog?: boolean;
		mode?: "image" | "video";
	},
): string {
	const cues = getCharacterPriorityVisualCues(character);

	if (isPovOnlyCharacter(character)) {
		// Use renderIdentity[1] (the hand/gear phrase) as the ONLY description.
		// Adding extra cues causes the last one to receive the verb after token expansion:
		// "gloved hand, dive computer, bubbles and wetsuit sleeves in frame grips the rail" — broken.
		// A single noun phrase is always grammatically safe as a subject.
		return character.renderIdentity[1] ?? cues[0] ?? character.id;
	}

	const label = character.label || cues[0] || character.id;
	// Case-insensitive dedup: strip cues that are identical to the label or that start with
	// the label text (e.g., label="Young female vlogger", cue="young female vlogger, 26").
	// Without this, image prompts get "Young female vlogger, young female vlogger, 26".
	const normalizedLabel = label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
	const detailCues = cues.filter((cue) => {
		const normalizedCue = cue.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
		return normalizedCue !== normalizedLabel && !normalizedCue.startsWith(normalizedLabel);
	});
	if (
		options?.mode === "video" &&
		!options?.compact &&
		!isNonStandardVideoCharacter(character)
	) {
		return label;
	}
	// Standard human in image prompt: one anchor cue max — reference image handles the rest
	if (
		options?.mode === "image" &&
		!options?.compact &&
		!isNonStandardVideoCharacter(character)
	) {
		const details = detailCues.slice(0, 1);
		return details.length ? `${label}, ${details[0]}` : label;
	}
	const maxDetails = options?.compact || options?.isVlog ? 1 : 4;
	const details = detailCues.slice(0, maxDetails);
	return details.length ? `${label}, ${details.join(", ")}` : label;
}

function isNonStandardVideoCharacter(
	character: ProjectCharacterProfile,
): boolean {
	if (character.videoIdentityRisk === "pov") return true;
	if (character.videoIdentityRisk === "fragile_form") return true;
	if (character.videoIdentityRisk === "normal") return false;
	if (isPovOnlyCharacter(character)) return true;
	return [
		character.label,
		character.role,
		...character.renderIdentity,
		...character.physicalTraits,
		...character.mustKeep,
	]
		.filter(Boolean)
		.some((cue) => NON_STANDARD_CHARACTER_RE.test(cue));
}

function buildSelectiveVideoCharacterFallback(params: {
	character: ProjectCharacterProfile;
	prompt: string;
	visibleCharacterCount: number;
}): string | null {
	if (isNonStandardVideoCharacter(params.character)) {
		return buildResolvedCharacterDescription(params.character, {
			mode: "video",
		});
	}

	if (promptMentionsCharacter(params.prompt, params.character)) {
		return buildResolvedCharacterDescription(params.character, {
			compact: true,
			mode: "video",
		});
	}

	if (params.visibleCharacterCount === 1) {
		return "preserve the same face and outfit from the source image";
	}

	return null;
}

/**
 * Replaces CHARACTER[id] tokens in a prompt with the canonical visual description
 * from the character profile. Image prompts keep the old strict fallback; video
 * prompts use selective reinforcement so identity does not consume motion beats.
 */
function resolveCharacterTokens(
	prompt: string,
	sceneCharacterIds: string[],
	casting: ProjectCharacterProfile[],
	options?: {
		missingCharacterFallback?: "all" | "selective-video";
		isVlog?: boolean;
		mode?: "image" | "video";
	},
): string {
	if (!casting.length) return prompt;

	const visibleChars = casting.filter((c) => sceneCharacterIds.includes(c.id));

	// Strip "keep CHARACTER[id] in frame" clauses before expansion — the system prompt forbids
	// them but the LLM sometimes ignores it, and after token expansion they become noise:
	// "keep muscular MMA fighter, buzz cut, tattooed arms in frame".
	const stripped = prompt
		.split(",")
		.filter((c) => {
			const t = c.trimStart().toLowerCase();
			return (
				!t.startsWith("keep character[") && !t.startsWith("hold character[")
			);
		})
		.join(",");
	const toProcess = stripped.trim().length >= 10 ? stripped : prompt;

	// Pre-process quantity prefixes before token resolution so the renderer never sees
	// "Ten red plaid shirt, thick glasses..." — the quantifier ends up in front of the
	// full cue list which breaks subject count parsing.
	// 2→ two tokens (first=full cues, second=cues[0]), 3→ three tokens
	// 4+→ first token + "N-1 identical copies" — avoids ballooning token repetitions.
	const preprocessed = toProcess.replace(
		/\b(two|a pair of|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+CHARACTER\[([^\]]+)\]/gi,
		(_, count, id) => {
			const n =
				(
					{
						two: 2,
						"a pair of": 2,
						three: 3,
						four: 4,
						five: 5,
						six: 6,
						seven: 7,
						eight: 8,
						nine: 9,
						ten: 10,
						eleven: 11,
						twelve: 12,
					} as Record<string, number>
				)[count.toLowerCase()] ?? 2;
			if (n === 2) return `CHARACTER[${id}] and another CHARACTER[${id}]`;
			if (n === 3)
				return `CHARACTER[${id}], another CHARACTER[${id}], and a third CHARACTER[${id}]`;
			return `CHARACTER[${id}] and ${n - 1} identical copies`;
		},
	);

	const usedIds = new Set<string>();
	const usageCount = new Map<string, number>();
	const resolved = preprocessed.replace(CHARACTER_TOKEN_RE, (_, id: string) => {
		// Resolve against full casting — if the LLM references a character not in the scene's
		// characterIds, still expand the token rather than letting it reach the renderer literally.
		const char = casting.find((c) => c.id === id);
		if (!char) return "";
		usedIds.add(id);
		const count = (usageCount.get(id) ?? 0) + 1;
		usageCount.set(id, count);
		// First occurrence: stable character handle + a few visual anchors. Repeat:
		// character handle only, so dense identity stays subordinate to the scene action.
		return count === 1
			? buildResolvedCharacterDescription(char, {
					isVlog: options?.isVlog,
					mode: options?.mode,
				})
			: buildResolvedCharacterDescription(char, {
					compact: true,
					mode: options?.mode,
				});
	});

	// Fallback: prepend descriptions for characters the LLM didn't token-reference
	const missing = visibleChars.filter(
		(c) =>
			!usedIds.has(c.id) &&
			!promptHasSceneCharacterCoverage({ prompt: resolved, characters: [c] }),
	);
	if (!missing.length) return resolved;

	const fallbackMode = options?.missingCharacterFallback ?? "all";
	const prefix = missing
		.map((c) =>
			fallbackMode === "selective-video"
				? buildSelectiveVideoCharacterFallback({
						character: c,
						prompt: resolved,
						visibleCharacterCount: visibleChars.length,
					})
				: buildResolvedCharacterDescription(c),
		)
		.filter((fragment): fragment is string => Boolean(fragment))
		.join(", ");
	if (!prefix) return resolved;
	return `${prefix}, ${resolved}`;
}

// ─── Framing hints ────────────────────────────────────────────────────────────

function buildStoryPhaseFramingHint(
	storyPhase: string | undefined,
	intent: string,
	duration: SceneDurationOption,
): string {
	switch (storyPhase ?? "build") {
		case "hook":
			return duration <= 5
				? "tight — single dominant element front-center, scroll-stop in under 0.5s"
				: "medium tight — strong immediate subject, minimal environment, readable instantly";
		case "build":
			return "medium — subject and environment in spatial relation, something about to change";
		case "escalation":
			return "medium tight — spatial compression, pressure visible in the frame, tightening toward the center of tension";
		case "climax":
			return "tight or medium tight — maximum intensity, compressed frame, decisive moment fills the screen";
		case "cta":
			return "medium wide — breathing room, subjects visible in relation to each other, open composition inviting response";
		case "payoff":
			return "wide — full tableau, complete context visible, resolution readable at a glance";
		default:
			if (intent === "reveal")
				return "medium to wide — give the reveal visual space to land";
			return "medium shot";
	}
}

// ─── Context builders ─────────────────────────────────────────────────────────

function buildCastDescription(
	casting: ProjectCharacterProfile[],
	options?: { isVlog?: boolean },
): string {
	if (!casting.length) return "No named characters.";
	return casting
		.map((c) => {
			const age = c.ageApprox ? ` (${c.ageApprox})` : "";
			const label = c.renderIdentity[0] ?? c.label;
			// For POV-only characters, expose only renderIdentity cues — mustKeep/wardrobe/physicalTraits
			// are behavioral constraints that pollute the LLM's subject-construction and cause it to
			// write descriptions like "never show face or body grips the boat edge".
			const cues = isPovOnlyCharacter(c)
				? c.renderIdentity.filter((t) => t !== label)
				: getCharacterPriorityVisualCues(c)
						.filter((t) => t !== label)
						.slice(0, options?.isVlog ? 3 : undefined);
			const traits = cues.join(", ");
			const risk =
				c.videoIdentityRisk && c.videoIdentityRisk !== "normal"
					? ` | videoIdentityRisk=${c.videoIdentityRisk}`
					: "";
			return `- ${label}${age}${risk}: ${traits}`;
		})
		.join("\n");
}

function buildVisibleCharacterTokenLookup(params: {
	scene: SceneBlueprint;
	casting: ProjectCharacterProfile[];
}): string | null {
	if (!params.scene.characterIds.length || !params.casting.length) return null;

	const visibleCharacters = params.casting.filter((character) =>
		params.scene.characterIds.includes(character.id),
	);
	if (!visibleCharacters.length) return null;

	// Format as token → description so the LLM understands this is a lookup table,
	// not content to copy into the prompt.
	return visibleCharacters
		.map(
			(c) =>
				`CHARACTER[${c.id}] → ${getCharacterPriorityVisualCues(c).slice(0, 5).join(", ")}`,
		)
		.join("; ");
}

function buildContinuityDescription(
	continuity: ProjectContinuityBible | null,
): string {
	if (!continuity) return "";
	const lines: string[] = [];
	if (continuity.era) lines.push(`Era: ${continuity.era}`);
	if (continuity.locationContext)
		lines.push(`Location: ${continuity.locationContext}`);
	if (continuity.timeOfDay) lines.push(`Time of day: ${continuity.timeOfDay}`);
	if (continuity.weather) lines.push(`Weather: ${continuity.weather}`);
	if (continuity.visualMotifs?.length)
		lines.push(`Visual motifs: ${continuity.visualMotifs.join(", ")}`);
	if (continuity.materialCulture?.length)
		lines.push(`Material culture: ${continuity.materialCulture.join(", ")}`);
	return lines.join("\n");
}

function buildSceneInput(
	scene: SceneBlueprint,
	prev: SceneBlueprint | undefined,
	next: SceneBlueprint | undefined,
	casting: ProjectCharacterProfile[],
	language: ProjectLanguage,
	isVlog: boolean,
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	const cameraMode = resolveMediaCameraMode(briefAnalysis);
	const isFixedInterview = cameraMode === "fixed_interview";

	// storyPhase is the primary narrative driver — the LLM uses it to calibrate energy,
	// framing register, and camera intensity for this beat in the arc.
	const storyPhase = scene.storyPhase ?? "build";
	const lines: string[] = [
		`Scene ${scene.order} (${scene.duration}s, storyPhase: ${storyPhase}, intent: ${scene.intent}):`,
	];
	if (scene.storyboardBrief) lines.push(`Story beat: ${scene.storyboardBrief}`);
	if (scene.narration) lines.push(`Narration: "${scene.narration}"`);
	if (isVlog && scene.narration) {
		lines.push(
			`Vlog spoken line: creator says this exact line in ${language === "en" ? "English" : "French"}: "${scene.narration}"`,
		);
		lines.push(
			"Diegetic replies: nearby people respond only in a language, sound, gesture, or behavior plausible for this world and era; do not make non-modern people speak modern French/English unless the brief makes that plausible",
		);
	}
	if (scene.visualSubject) lines.push(`Subject: ${scene.visualSubject}`);
	if (scene.discoveryPoint) lines.push(`Discovery: ${scene.discoveryPoint}`);
	if (scene.motionBeat) lines.push(`Motion beat: ${scene.motionBeat}`);
	if (scene.motionBeat && !isFixedInterview) {
		const vTarget =
			scene.duration === 3
				? 3
				: scene.duration === 7
					? 7
					: scene.duration === 10
						? 9
						: 5;
		lines.push(
			`videoPrompt: ${vTarget} clauses — clause 1 is camera, clauses 2–${vTarget} expand the motion beat above into sequential physical events, one new thing per clause`,
		);
	}
	if (scene.locationAnchor) lines.push(`Location: ${scene.locationAnchor}`);
	if (scene.ambience) lines.push(`Lighting/mood: ${scene.ambience}`);
	lines.push(
		`Framing register: ${buildStoryPhaseFramingHint(storyPhase, scene.intent, scene.duration)}`,
	);
	if (scene.startingFrame)
		lines.push(`Spatial anchor (opening composition): ${scene.startingFrame}`);
	if (scene.turningPoint) lines.push(`Motion pivot: ${scene.turningPoint}`);
	if (scene.endingFrame)
		lines.push(`Emotional register (tone to land on): ${scene.endingFrame}`);
	const signals = scene.sceneSignals
		? Object.entries(scene.sceneSignals)
				.filter(([, v]) => v)
				.map(([k, v]) => `${k}=${v}`)
				.join(", ")
		: "";
	if (signals) lines.push(`Signals: ${signals}`);
	if (scene.shotIntent) lines.push(`Shot intent: ${scene.shotIntent}`);
	if (scene.cameraFeel) lines.push(`Camera feel: ${scene.cameraFeel}`);
	if (scene.dramaticFocus) lines.push(`Dramatic focus: ${scene.dramaticFocus}`);
	lines.push(...buildCameraSceneHints("image", briefAnalysis));
	lines.push(...buildCameraSceneHints("video", briefAnalysis));
	if (scene.forbidden?.length)
		lines.push(`Forbidden: ${scene.forbidden.join(", ")}`);
	if (prev) {
		const handoff: string[] = [];
		if (prev.endingFrame) handoff.push(`register: ${prev.endingFrame}`);
		if (prev.locationAnchor) handoff.push(`location: ${prev.locationAnchor}`);
		if (handoff.length)
			lines.push(
				`Visual handoff from scene ${prev.order} — ${handoff.join(", ")}`,
			);
	}
	if (next) {
		const handoff: string[] = [];
		if (next.locationAnchor) handoff.push(`location: ${next.locationAnchor}`);
		if (next.startingFrame) handoff.push(`opens on: ${next.startingFrame}`);
		if (handoff.length)
			lines.push(`Leads into scene ${next.order} — ${handoff.join(", ")}`);
	}
	if (scene.characterIds.length) {
		lines.push(`Characters visible: ${scene.characterIds.join(", ")}`);
		const tokenLookup = buildVisibleCharacterTokenLookup({ scene, casting });
		if (tokenLookup) {
			lines.push(
				`Character token lookup (reference only — do not copy into prompts): ${tokenLookup}`,
			);
		}
	} else if (casting.length) {
		// No explicit per-scene assignment yet — expose full cast so the LLM can reference
		// correct CHARACTER[id] tokens and decide which characters are physically present.
		const allTokens = casting
			.map(
				(c) =>
					`CHARACTER[${c.id}] → ${getCharacterPriorityVisualCues(c).slice(0, 5).join(", ")}`,
			)
			.join("; ");
		lines.push(
			`Cast available — use CHARACTER[id] tokens only for characters physically present per the scene brief; list present IDs in characterIds output: ${allTokens}`,
		);
	} else {
		lines.push("Characters visible: none (atmospheric shot)");
	}
	// Form lock — gives the LLM the primary form label so it writes form-consistent action verbs.
	// Critical for non-standard morphologies (anthropomorphic animals, hybrids): the video generation
	// model needs action verbs like "rises upright on two legs" embedded in each clause, not just
	// the expanded token description, to prevent visual form drift across clips.
	const visibleChars = scene.characterIds.length
		? casting.filter((c) => scene.characterIds.includes(c.id))
		: casting;
	const charFormLock = visibleChars
		.map((c) =>
			c.renderIdentity[0]
				? `CHARACTER[${c.id}] is a ${c.renderIdentity[0]}`
				: null,
		)
		.filter((x): x is string => x !== null);
	if (charFormLock.length) {
		lines.push(
			`Character form lock (use form-preserving action verbs in videoPrompt): ${charFormLock.join(", ")}`,
		);
	}
	return lines.join("\n");
}

export interface SceneMediaPromptsOptions {
	sceneBlueprints: SceneBlueprint[];
	sourcePrompt: string;
	visualStyle: VideoVisualStyle;
	template: VideoTemplate;
	language: ProjectLanguage;
	tone?: VideoTone;
	audioMode?: VideoAudioMode;
	subtitleEnabled?: boolean;
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
	consistencyBible?: string | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	traceGroupId: string;
	onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}


export interface SceneMediaCombinedResult {
	order: number;
	narration?: string;
	imagePrompt: string;
	videoPrompt: string;
	characterIds?: string[];
}

/**
 * Single LLM call that generates both imagePrompt and videoPrompt per scene.
 * Replaces two separate parallel calls with one unified call for better cross-prompt consistency.
 */
export async function generateSceneMediaPrompts(
	opts: SceneMediaPromptsOptions,
): Promise<Map<number, SceneMediaCombinedResult> | null> {
	const isStreetInterview = isStreetInterviewBrief(opts.briefAnalysis);
	const isVlog = isVlogBrief(opts.briefAnalysis);
	const briefAnalysisInstruction = buildBriefAnalysisDirectionInstruction(
		opts.briefAnalysis,
	);
	const imageFormatRuleBlock = buildMediaPromptRuleBlock({
		mode: "image",
		template: opts.template,
		briefAnalysis: opts.briefAnalysis,
	});
	const videoFormatRuleBlock = buildMediaPromptRuleBlock({
		mode: "video",
		template: opts.template,
		briefAnalysis: opts.briefAnalysis,
	});

	const castDescription = buildCastDescription(opts.casting, { isVlog });
	const continuityDescription = buildContinuityDescription(opts.continuity);

	// When the blueprint has no explicit character assignment yet, treat all
	// casting members as potentially visible so the LLM receives the correct
	// CHARACTER[id] token lookup and writes proper IDs instead of guessing.
	const sceneContext = opts.sceneBlueprints
		.map((scene, i) => {
			const effectiveScene =
				scene.characterIds.length === 0 && opts.casting.length > 0
					? { ...scene, characterIds: opts.casting.map((c) => c.id) }
					: scene;
			return buildSceneInput(
				effectiveScene,
				opts.sceneBlueprints[i - 1],
				opts.sceneBlueprints[i + 1],
				opts.casting,
				opts.language,
				isVlog,
				opts.briefAnalysis,
			);
		})
		.join("\n\n");

	const userPrompt = `Original creative brief (must preserve the specific weird, social, local, or story details when they are scene-relevant):
${opts.sourcePrompt}

Scene packages:
${sceneContext}`;

	const castBlock = `casting — Character visual descriptions are injected automatically by the backend. Use the token CHARACTER[id] to reference each visible character.
- In image prompts, tokens may expand to fuller visual anchors because the image must establish the subject clearly.
- In video prompts, ordinary humans already visible in the source image keep minimal token expansion; use CHARACTER[id] as a continuity handle, not as a cue dump. Stronger identity expansion is reserved for non-standard bodies, fragile forms, POV characters, or characters the source image does not already anchor clearly.
- Do NOT write species, costume, or gear details yourself unless the scene truly depends on that non-standard form and the token system is the only way to preserve it.
${castDescription}`;

	const continuityBlock = continuityDescription
		? `CONTINUITY\n${continuityDescription}`
		: "";

	const narrationLengthInstruction = buildNarrationLengthInstruction({
		plannedScenes: opts.sceneBlueprints as Array<{ order: number; duration: 3 | 5 | 7 | 10 }>,
		language: opts.language,
	});
	const narrationDeliveryInstruction = buildNarrationDeliveryInstruction({
		subtitleEnabled: opts.subtitleEnabled ?? true,
	});
	const hasCtaScene = opts.sceneBlueprints.some((s) => s.storyPhase === "cta");
	const normalizedVisualStyle = normalizeVideoVisualStyle(opts.visualStyle);
	const styleNarrationRules = buildStyleSpecificNarrationRules(normalizedVisualStyle);
	const scene1HookRule = buildScene1HookRule(normalizedVisualStyle);
	const ctaNarrationRule = hasCtaScene
		? buildCtaNarrationRule(normalizedVisualStyle, { isVlog })
		: "";
	const streetInterviewSpeechInstruction = buildStreetInterviewSpeechInstruction({ isStreetInterview });
	const vlogSpeechInstruction = buildVlogSpeechInstruction({ isVlog, isStreetInterview });
	const toneNarrationRules = buildToneSpecificNarrationRules(opts.tone ?? "humor");
	const audioModeInstruction = AUDIO_MODE_INSTRUCTION[opts.audioMode ?? "narration"];

	const promptWriterRole = buildPromptWriterRole(
		isVlog,
		isStreetInterview,
		opts.visualStyle,
	);

	const combinedSystemPrompt = `You are a ${promptWriterRole} for an AI short-form video generator. For each scene, output narration, imagePrompt (frozen first-frame), and videoPrompt (motion clause sequence).

LANGUAGE: imagePrompt must ALWAYS be written in English. videoPrompt motion clauses must be written in English. narration must be written in ${opts.language === "en" ? "English" : "French"} — the project language. Spoken dialogue in videoPrompt is the only exception (project language or diegetically plausible speech).

VISUAL BASELINE — generic only. The briefAnalysis production contract below is more specific and wins over this baseline:
- ${buildVisualBaselineForStyle(opts.visualStyle, opts.briefAnalysis?.productionProfile.aestheticStyle)}

${castBlock}
${continuityBlock}
${briefAnalysisInstruction}
${opts.consistencyBible ? `\nVISUAL CONSISTENCY BIBLE — palette, lighting, and texture already applied as a shared baseline. Do NOT copy or append it — add scene-specific content on top.\n${opts.consistencyBible}\n` : ""}

━━━ NARRATION RULES ━━━

${LANGUAGE_INSTRUCTION[opts.language]}

${audioModeInstruction}

${narrationLengthInstruction}

${narrationDeliveryInstruction}
${streetInterviewSpeechInstruction}
${vlogSpeechInstruction}
${scene1HookRule}

${styleNarrationRules}
${toneNarrationRules}

${ctaNarrationRule}

${GLOBAL_NARRATION_RULES}

${SCENE_CONTINUITY_RULES}

${INTENT_NARRATION_EXAMPLES}

${NARRATION_FEW_SHOT}

NARRATION FROM BEAT — the narration must reference the specific named object, place, or action from the story beat for that scene. Thin atmospheric captions are forbidden when the beat contains a concrete named detail.

REVEAL/PAYOFF NARRATION — for scenes with intent=reveal, intent=payoff, or storyPhase=payoff: the FIRST main clause must name what IS there. The viewer can see the transition happen — they need the narration to tell them what they are SEEING.

TUTORIAL NARRATION OVERRIDE:
- For recipe or how-to scenes, narration must prioritize the dish, ingredient, tool, or technique over the performer.
- Scene 1 of a tutorial should begin by naming the finished result itself, not by reintroducing the performer.
- Avoid repeating the character in every scene when the step is really about a cooking action. Prefer the step: "Le guanciale crépite", "Les spaghetti restent al dente", "Les oeufs et le pecorino deviennent une crème lisse."

━━━ IMAGE PROMPT RULES ━━━

COLOR AND LIGHTING ARC — Use the "Lighting/mood" field per scene to set color temperature, grading, and atmospheric register. Adjacent scenes must share consistent visual tone unless a scene signals an explicit shift.

VERTICAL MOBILE FRAMING — All content is displayed in 9:16 portrait format on mobile (TikTok/Reels):
- Place the main subject in the upper or center portion of the vertical frame — never low or cut at the bottom where platform UI overlaps
- The subject must be immediately readable in under 0.5 seconds of scroll
- Avoid wide horizontal compositions designed for 16:9 — think vertical poster, not cinema frame

STORY PHASE DIRECTION — composition intensity per storyPhase:
- hook: THUMBNAIL FRAME — premise readable in 0.5s, no atmospheric vagueness. Both opposing sides visible and spatially opposed if applicable.
- build: medium composition — subject and environment in spatial relation, something about to change but hasn't yet.
- escalation: spatial compression — tighter than build. Reduce background, bring tension elements closer to camera.
- climax: peak intensity — decisive moment fills the screen, maximum visual contrast.
- cta: medium wide — breathing room, open composition inviting response.
- payoff: CONSEQUENCE (wide tableau, story visibly over) or DISCOVERY (medium hold on the discovered object, 30–50% of frame, specific material and texture — NOT a wide vista).

imagePrompt rules:
- LANGUAGE: imagePrompt is ALWAYS in English — even when the project language is French. Never use French words, accents, or phrases in an imagePrompt. Every noun, adjective, and descriptor must be in English.
- Target 40–55 words. Hard max 75 words. The backend appends a ~20–30 word suffix — leave room. Precision beats completeness.
- Structure: [specific subject + action or state], [environment + spatial depth], [light quality], [atmospheric tone]
- "Spatial anchor (opening composition)" is the primary compositional anchor — establish environment, subject positions, and scene geometry from this.
- "Emotional register" is the tone to land on — not a new composition or close-up to cut to.
- "Framing register" and "Lighting/mood" are mandatory directing constraints. Resolve "Framing register" into a visual description — do NOT output the label literally; describe what it means spatially.
- The imagePrompt IS the first frame (T=0) — depict the OPENING state, after any previous transition has already completed.
  BAD: "first-person glide emerging from the crack into the chamber" — motion, not a frame
  GOOD: "inside the stone chamber, torch beam cutting across a statue silhouette, dust suspended in the water"
- Capture one frozen ${isStreetInterview ? "raw vertical phone interview frame" : isVlog ? "vertical phone-vlog frame" : "hyperreal captured frame"} — no motion, no time passing described.
- CATASTROPHE/DESTRUCTION: wide or medium to show the full environment — shocked expressions are secondary detail.
- Do NOT copy field labels into your output — resolve them into natural prose.
- Do NOT write editorial or interpretive statements. Only describe what is visually present in the frame.
  FORBIDDEN: abstract emotional or atmospheric summaries ("panic rising", "sense of isolation", "awe and disbelief", "tension is palpable", "wonder fills", "dread settles", "oppressive silence", "heavy with [abstract]", "evoking [quality]", "retro-futuristic", "dreamlike", "otherworldly" as standalone) → replace with the specific physical detail, object, material, or spatial fact that produces the effect.
  EXAMPLE: "panic rising" → WRITE: "bubbles accelerating upward, fins kicking harder"
- VISUAL TEST — before finalizing, test every phrase: "Can an image generator draw this from the description alone?" No object, no material, no color, no spatial position, no physical action = fails. Delete and replace.
- For each character in 'Characters visible', place CHARACTER[id] at the natural subject position.
- Do NOT write species, clothing, or appearance details — the token handles it.
- NEVER write CHARACTER[id]'s [body part] — the possessive attaches to the last expanded trait and breaks grammar. Write "CHARACTER[id] holds/grips/extends [part]" or "the [part] of CHARACTER[id]" instead.
- PAYOFF OVERRIDE:
  CONSEQUENCE PAYOFF (character/social/narrative): wide tableau, story visibly over, figures small against the world.
  DISCOVERY PAYOFF (specific physical object IS the payoff): medium hold anchored on the DISCOVERY OBJECT filling 30–50% of frame. Exact physical detail: material, texture, scale, lighting. NOT a wide vista.
- IMAGE FROM BEAT — the imagePrompt must anchor on the specific named element from the story beat: the named object, person, surface, or action the user wrote. Generic wide establishing shots are forbidden when the beat contains a concrete named detail.
${imageFormatRuleBlock}

━━━ VIDEO PROMPT RULES ━━━

CHARACTER TOKEN RULES:
- Use CHARACTER[id] tokens only — never write the character's name or label directly in the clause alongside the token. Writing "Antique Engineer, CHARACTER[antique-engineer] tightens..." produces "Antique Engineer, focused antique engineer tightens..." — a duplicate. Write only "CHARACTER[antique-engineer] tightens..." instead.
- NEVER write CHARACTER[id]'s [noun] — the possessive attaches to the last expanded trait and breaks grammar. Write "CHARACTER[id] grips/raises/extends [noun]" instead.

CHARACTER FORM PERSISTENCE:
Each scene carries a "Character form lock" field. Every clause where a character acts must contain a verb phrase only possible in their actual form.

STORY PHASE DIRECTION — camera energy per storyPhase:
- hook: tight locked hold or fast push in — style camera vocabulary suspended; scroll-stop required
- build: medium movement, style vocabulary in effect, latent tension visible
- escalation: compressed movement, tighter than build, spatial pressure visible
- climax: rapid/frantic camera — slow vocabulary suspended even in slow styles
- cta: release movement, pull back to medium wide, both subjects visible
- payoff: CONSEQUENCE — one decisive move settling to stillness; DISCOVERY — slow push in on object then pull back revealing scale

videoPrompt rules:
- Motion/action clauses in English; quoted spoken dialogue may use the project language for the creator and diegetically plausible speech/sounds for other characters.
- Keep the prompt as comma-separated motion clauses. Do not ask for generated subtitles, captions, labels, social UI, or text overlays.
- Do not repeat the full subject label or full identity description in multiple clauses of the same prompt. After the acting subject is clearly established, subsequent clauses should advance motion, food behavior, or camera state.
- For non-standard performers such as animals, mascots, or creatures doing human tasks, preserve the form through concrete action verbs, not by re-describing the performer over and over.
- In cooking/tutorial scenes, the food transformation is the star after the first readable subject clause: sauce thickens, steam rises, fat renders, cheese melts, pepper falls, pasta twists. Do not spend later clauses reintroducing the cook.

TEMPORAL SEQUENCE — the most important rule:
Each clause is approximately one second of visible change. Clauses are SEQUENTIAL, not simultaneous.
- 3s: 3 clauses. 5s: 5–6 clauses. 7s: 7–8 clauses. 10s: 9–10 clauses. These are HARD minimums.
- Clause 1: camera register — one clause only, pure camera mode.
- Clauses 2–N: subject motion, each a new event. No clause repeats or restates a previous one.

CLIP START CONSTRAINT — every videoPrompt must start from the imagePrompt's depicted state:
- Clause 1 sets the camera FROM the imagePrompt state, not arriving at it.
- NEVER use "plunge", "emerge into", "drift into", "enter", "break through" in clause 1 when imagePrompt shows post-entry state.

VLOG ONE-HAND CONSTRAINT — applies to all selfie / arm-length vlog shots:
The creator holds the phone with one extended arm. Only the FREE hand can perform visible actions.
- ALLOWED: show a single object in free hand, pull clothing, touch a surface, point, take a document, brace against a wall, react emotionally.
- FORBIDDEN in imagePrompt and videoPrompt: applying a bandage on their own arm, carrying crates or heavy objects with both arms, climbing with both hands, actions that require releasing the phone. If a scene brief describes a two-hand action, simplify it to what one hand can realistically do.
- PHYSICAL GRAB / PULL: if another character grabs or drags the creator, the camera arm moves too — write the camera lurch into the clause rather than maintaining a composed selfie.

CLAUSE 1 — CAMERA REGISTER:
Set the camera mode using the style vocabulary and storyPhase. One clause only.
- vlog: "arm-length selfie hold", "handheld phone follow", "mirror selfie hold"
- what_if/mashup: "dramatic wide hold revealing [impossible element]" or "slow push in toward [impossible artifact]"
- historical/documentary: "slow measured pan across [subject]" or "deliberate hold on [subject]"
- hook/action: "tight hold on [subject]" or "fast push in toward [subject]"

CLAUSES 2–N — SUBJECT ACTION:
Every clause must contain an active verb describing new physical motion, state change, or reaction. Forbidden as standalone clauses:
- Static positions: "CHARACTER[x] stands ready" ← zero motion
- Emotional states: "eyes locked", "confident expression" ← not visible motion
- Atmospheric summaries: "tension mounts", "silence reigns" ← abstract

COOKING / HAND-LED ACTIONS:
- If the performer is an animal or another non-human character, keep the hand/paw actions small, soft, and physically plausible: nudges, steadies, taps, grips lightly, stirs, sprinkles, slides, lifts gently.
- Avoid impossible dexterity, violent flourishes, or unnecessary choreography. The clip should feel stable, readable, and usable as food footage first.
- If a step would otherwise be "waiting", replace it with visible food change: bubbling water, guanciale crisping, sauce coating, pepper falling, steam thickening.

FILLING 7s AND 10s SCENES — once character hand actions are spent, fill remaining clauses with CONCRETE ENVIRONMENTAL EVENTS:
ALLOWED: "a rock breaks loose and tumbles past the lens", "the water darkens as sediment clouds the frame", "the torch beam dims and stabilizes"
FORBIDDEN: "tension fills the space", "silence returns", "the weight of the ocean presses in"

SCENE CONTINUITY:
- "Visual handoff from scene N" gives the visual state to connect to.
- Location must stay consistent across adjacent scenes unless explicitly signaled otherwise.

TRANSITION BRIDGE — last clause of videoPrompt:
When "Leads into scene N — opens on: [state]" is present, write the LAST clause as the visual bridge toward that opening state.
${videoFormatRuleBlock}

━━━ OUTPUT ━━━

For each character in 'Characters visible', place CHARACTER[id] in imagePrompt at the natural subject position. If 'Characters visible' is empty and 'Cast available' is present, place only the character(s) physically present in this scene based on the scene brief.

characterIds: for each scene, list the IDs of cast members who are physically visible — only those who appear per the scene brief. Use IDs from the cast list exactly as written (e.g. "la-narratrice", not "CHARACTER[la-narratrice]"). Do not include all cast by default.

Return valid JSON only:
{ "scenes": [{ "order": number, "narration": string, "imagePrompt": string, "videoPrompt": string, "characterIds": string[] }] }`;

	const raw = await generateJsonText({
		systemPrompt: combinedSystemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "media_prompts",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.5,
		tier: "quality",
		onLog: opts.onLog,
	});

	let parsed = tryParseJson<{
		scenes?: Array<{ order?: number; narration?: string; imagePrompt?: string; videoPrompt?: string; characterIds?: unknown }>;
	}>(raw);

	if (!parsed) {
		const retryRaw = await generateJsonText({
			systemPrompt: combinedSystemPrompt,
			userPrompt: `${userPrompt}\n\nReturn strictly valid JSON only. No markdown fences, no commentary, no text before or after the JSON object.`,
			provider: opts.provider,
			traceGroupId: opts.traceGroupId,
			requestKind: "media_prompts",
			openaiApiKey: opts.openaiApiKey,
			falApiKey: opts.falApiKey,
			anthropicApiKey: opts.anthropicApiKey,
			temperature: 0.2,
			tier: "quality",
			onLog: opts.onLog,
		});
		parsed = tryParseJson(retryRaw);
	}

	if (!parsed?.scenes?.length) return null;

	const blueprintByOrder = new Map(
		opts.sceneBlueprints.map((b) => [b.order, b]),
	);

	const results = new Map<number, SceneMediaCombinedResult>();
	for (const s of parsed.scenes) {
		if (typeof s?.order !== "number" || !s.imagePrompt || !s.videoPrompt) continue;

		const blueprint = blueprintByOrder.get(s.order);

		// Prefer LLM-returned per-scene characterIds (validated against actual cast).
		// Fall back to blueprint ids, then to the full cast so resolveCharacterTokens
		// always has token definitions to work with.
		const llmCharacterIds = Array.isArray(s.characterIds)
			? (s.characterIds as unknown[]).filter(
					(id): id is string =>
						typeof id === "string" && opts.casting.some((c) => c.id === id),
				)
			: [];
		const sceneCharacterIds =
			llmCharacterIds.length > 0
				? llmCharacterIds
				: (blueprint?.characterIds?.length ?? 0) > 0
					? blueprint!.characterIds
					: opts.casting.map((c) => c.id);

		const cleanedImagePrompt = normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt;
		const resolvedImagePrompt = resolveCharacterTokens(
			cleanedImagePrompt,
			sceneCharacterIds,
			opts.casting,
			{ isVlog, mode: "image" },
		);

		const cleanedVideoPrompt = normalizeMediaPrompt(s.videoPrompt) ?? s.videoPrompt;
		validateVideoPromptClause1(cleanedVideoPrompt, s.order, opts.traceGroupId);
		const resolvedVideoPrompt = resolveCharacterTokens(
			cleanedVideoPrompt,
			sceneCharacterIds,
			opts.casting,
			{ missingCharacterFallback: "selective-video", isVlog, mode: "video" },
		);

		const clauseWarning = validateClauseCount(
			resolvedVideoPrompt,
			blueprint?.duration ?? 7,
		);
		if (clauseWarning) {
			console.warn(
				`[mediaPromptWriter] scene ${s.order} ${opts.traceGroupId}: ${clauseWarning}`,
			);
		}
		validateImagePromptWordCount(resolvedImagePrompt, s.order, opts.traceGroupId);

		results.set(s.order, {
			order: s.order,
			narration: typeof s.narration === "string" ? s.narration.trim() : undefined,
			imagePrompt: resolvedImagePrompt,
			videoPrompt: resolvedVideoPrompt,
			// Use LLM-determined ids when available so sceneWriter can set hasExplicitCharacterIds
			characterIds: llmCharacterIds.length > 0 ? llmCharacterIds : undefined,
		});
	}

	return results.size > 0 ? results : null;
}
