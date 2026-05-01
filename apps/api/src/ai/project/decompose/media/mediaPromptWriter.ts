import {
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
	type VideoTemplate,
	type VideoVisualStyle,
	normalizeVideoVisualStyle,
} from "@framly/shared";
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
	const detailCues = cues.filter((cue) => cue !== label);
	if (
		options?.mode === "video" &&
		!options?.compact &&
		!isNonStandardVideoCharacter(character)
	) {
		return label;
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
	if (!sceneCharacterIds.length || !casting.length) return prompt;

	const visibleChars = casting.filter((c) => sceneCharacterIds.includes(c.id));
	if (!visibleChars.length && !casting.length) return prompt;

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
	lines.push(
		scene.characterIds.length
			? `Characters visible: ${scene.characterIds.join(", ")}`
			: "Characters visible: none (atmospheric shot)",
	);
	const tokenLookup = buildVisibleCharacterTokenLookup({ scene, casting });
	if (tokenLookup) {
		lines.push(
			`Character token lookup (reference only — do not copy into prompts): ${tokenLookup}`,
		);
	}
	// Form lock — gives the LLM the primary form label so it writes form-consistent action verbs.
	// Critical for non-standard morphologies (anthropomorphic animals, hybrids): the video generation
	// model needs action verbs like "rises upright on two legs" embedded in each clause, not just
	// the expanded token description, to prevent visual form drift across clips.
	const visibleChars = casting.filter((c) => scene.characterIds.includes(c.id));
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

// ─── Public export ────────────────────────────────────────────────────────────

export interface SceneImagePromptResult {
	order: number;
	imagePrompt: string;
	characterIds?: string[];
	imagePromptReady: true;
}

export interface SceneVideoPromptResult {
	order: number;
	videoPrompt: string;
	characterIds?: string[];
}

export interface SceneMediaPromptsOptions {
	sceneBlueprints: SceneBlueprint[];
	sourcePrompt: string;
	visualStyle: VideoVisualStyle;
	template: VideoTemplate;
	language: ProjectLanguage;
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
	consistencyBible?: string | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	lowQuality?: boolean;
	traceGroupId: string;
	onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

type MediaPromptGenerationMode = "image" | "video";

async function generateSceneMediaPromptParts(
	opts: SceneMediaPromptsOptions,
	mode: MediaPromptGenerationMode,
): Promise<{
	imageResults?: Map<number, SceneImagePromptResult>;
	videoResults?: Map<number, SceneVideoPromptResult>;
} | null> {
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

	// Scene context is shared between both LLM calls
	const sceneContext = opts.sceneBlueprints
		.map((scene, i) =>
			buildSceneInput(
				scene,
				opts.sceneBlueprints[i - 1],
				opts.sceneBlueprints[i + 1],
				opts.casting,
				opts.language,
				isVlog,
				opts.briefAnalysis,
			),
		)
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

	const promptWriterRole = buildPromptWriterRole(
		isVlog,
		isStreetInterview,
		opts.visualStyle,
	);

	// ── IMAGE SYSTEM PROMPT ────────────────────────────────────────────────────
	const imageSystemPrompt = `You are a ${promptWriterRole} for an AI short-form video generator. Your only output is imagePrompt — one frozen first-frame per scene.

LANGUAGE: imagePrompt must ALWAYS be written in English — mandatory regardless of narration language. Never use French or any non-English words. When referencing characters, translate non-English labels to English (e.g. "Père" → "Father", "Mère" → "Mother", "Grand frère" → "older brother").

VISUAL BASELINE — generic only. The briefAnalysis production contract below is more specific and wins over this baseline:
- ${buildVisualBaselineForStyle(opts.visualStyle, opts.briefAnalysis?.productionProfile.aestheticStyle)}

${castBlock}
${continuityBlock}
${briefAnalysisInstruction}
${opts.consistencyBible ? `\nVISUAL CONSISTENCY BIBLE — palette, lighting, and texture already applied as a shared baseline. Do NOT copy or append it — add scene-specific content on top.\n${opts.consistencyBible}\n` : ""}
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
  FORBIDDEN: "panic rising" → WRITE: "bubbles accelerating upward, fins kicking harder"
  FORBIDDEN: "sense of isolation and risk" → WRITE: "no walls visible beyond the tunnel, blackness past the flashlight edge"
  FORBIDDEN: "awe and disbelief at the [object]" → WRITE: the object itself with texture/scale detail
  FORBIDDEN: "silent confrontation with [abstract]" → WRITE: the physical detail the character faces
  FORBIDDEN: "tension is palpable", "overwhelmed by", "paralyzed by", "wonder fills", "dread settles", "oppressive silence", "heavy with [abstract]", "atmosphere of [abstract]" — replace every one with a physical observable detail.
  FORBIDDEN: "evoking [abstract quality]" → name the specific object, mechanism, or material that produces the effect
  FORBIDDEN: "the world quiet and [state]" → name the specific empty surface, material scale, and light quality
  FORBIDDEN: "busy, harmonious, filled with [abstract]" → list the specific objects visible in the frame with positions and materials
  FORBIDDEN: "retro-futuristic", "dreamlike", "surreal quality", "otherworldly" as standalone descriptors → describe exact materials, mechanisms, and spatial facts instead
- VISUAL TEST — before finalizing, test every phrase: "Can an image generator draw this from the description alone?" No object, no material, no color, no spatial position, no physical action = fails. Delete and replace.
  FAILS: "oppressive silence and claustrophobic depth" → "walls 40 cm apart on both sides, ceiling just above the torch beam"
  FAILS: "personal confrontation with the artifact" → "swastika and REICHSBANK 1944 in sharp relief under direct torchlight"
  PASSES: "rust-streaked hull, barnacles on the lower edge, algae trailing from the joints"
- Favor phone-camera plausibility, believable everyday color, physical texture.
- For each character in 'Characters visible', place CHARACTER[id] at the natural subject position.
- Do NOT write species, clothing, or appearance details — the token handles it.
- NEVER write CHARACTER[id]'s [body part] — the possessive attaches to the last expanded trait and breaks grammar. Write "CHARACTER[id] holds/grips/extends [part]" or "the [part] of CHARACTER[id]" instead.
- HOOK SCENES (storyPhase=hook): single most striking visual, premise visible at a glance. No establishing shot logic.
- ESCALATION SCENES (storyPhase=escalation): spatially tighter than build scenes. Compress environment, bring subjects closer to camera.
- PAYOFF OVERRIDE:
  CONSEQUENCE PAYOFF (character/social/narrative): wide tableau, story visibly over, figures small against the world.
  DISCOVERY PAYOFF (specific physical object IS the payoff): medium hold anchored on the DISCOVERY OBJECT filling 30–50% of frame. Exact physical detail: material, texture, scale, lighting. NOT a wide vista.
${imageFormatRuleBlock}

For each character in 'Characters visible', place CHARACTER[id] in imagePrompt. If 'Characters visible' is empty, use no tokens.

Return valid JSON only:
{ "scenes": [{ "order": number, "imagePrompt": string }] }`;

	// ── VIDEO SYSTEM PROMPT ────────────────────────────────────────────────────
	const videoSystemPrompt = `You are a sequential video prompt writer for an AI short-form video generator. Your only output is videoPrompt — a comma-separated sequence of motion clauses per scene.

	LANGUAGE: videoPrompt motion clauses must be written in English. Spoken dialogue is the only exception: quote the creator's exact Narration in the project language, and quote other characters only in diegetically plausible language/sounds for their world. Keep the prompt comma-separated.

CHARACTER TOKEN RULES:
- Use CHARACTER[id] tokens only — never write the character's name or label directly in the clause alongside the token. Writing "Antique Engineer, CHARACTER[antique-engineer] tightens..." produces "Antique Engineer, focused antique engineer tightens..." — a duplicate. Write only "CHARACTER[antique-engineer] tightens..." instead.
- NEVER write CHARACTER[id]'s [noun] — the possessive attaches to the last expanded trait and breaks grammar. Write "CHARACTER[id] grips/raises/extends [noun]" instead.
${castBlock}
${continuityBlock}
${briefAnalysisInstruction}

CHARACTER FORM PERSISTENCE:
Each scene carries a "Character form lock" field. Every clause where a character acts must contain a verb phrase only possible in their actual form.
- Tiger with human body: "charges on two legs, arms pumping" (not "charges" alone — ambiguous quadruped)
- Giant: "leans down, one massive arm extended toward the crowd"
- Robot: "extends a mechanical arm, torso locked in place"
- Regular human: standard verbs, no special anchoring needed.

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

TEMPORAL SEQUENCE — the most important rule:
Each clause is approximately one second of visible change. Clauses are SEQUENTIAL, not simultaneous. Before each clause: "What NEW thing has changed that was not true one second ago?"
- 3s: 3 clauses. 5s: 5–6 clauses. 7s: 7–8 clauses. 10s: 9–10 clauses. These are HARD minimums.
- CLAUSE COUNT CHECK — count your commas before submitting. For a 10s scene: fewer than 8 clauses = not done. Renderer freezes the last frame to fill unused duration.
- Clause 1: camera register — one clause only, pure camera mode, no "as [action]" appended.
- Clauses 2–N: subject motion, each a new event. No clause repeats or restates a previous one.
- The "videoPrompt target" field gives the exact clause count — hit it exactly.

CLIP START CONSTRAINT — every clause must start from the imagePrompt's depicted state:
- Clause 1 sets the camera FROM the imagePrompt state, not arriving at it.
- NEVER use "plunge", "emerge into", "drift into", "enter", "break through" in clause 1 when imagePrompt shows post-entry state.
  BAD (image shows underwater): "first-person plunge beneath the surface"
  GOOD (image shows underwater): "first-person descent through open water"
  BAD (image shows inside chamber): "first-person slow drift into the chamber"
  GOOD (image shows inside chamber): "first-person slow hold inside the vast stone chamber"

CLAUSE 1 — CAMERA REGISTER:
Set the camera mode using the style vocabulary and storyPhase. One clause only.
BAD: "medium frantic hold as hands scramble through the passage" ← action bleeds in
GOOD: "medium frantic hold inside the collapsing passage"
- vlog: "arm-length selfie hold", "handheld phone follow", "mirror selfie hold", "walking handheld hold", "quick phone flip toward [subject]"
- what_if/mashup: "dramatic wide hold revealing [impossible element] against [context]" or "slow push in toward [impossible artifact]"
- historical/documentary: "slow measured pan across [subject]" or "deliberate hold on [subject]"
- hook/action: "tight hold on [subject]" or "fast push in toward [subject]"

HOOK OVERRIDE — storyPhase=hook ignores style camera vocabulary:
Use "tight locked hold on [subject]", "fast push in toward [subject]", or "wide explosive reveal pulling out from [subject]".

CLIMAX OVERRIDE — storyPhase=climax or storyPhase=distortion:
Even in slow-camera styles, use "rapid shaking hold", "frantic push through", "violent pull-back".

PAYOFF OVERRIDE — storyPhase=payoff:
CONSEQUENCE PAYOFF: one decisive camera move settling into stillness. Wide pull-back slowing to a hold.
DISCOVERY PAYOFF (physical object or place IS the reward): slow push in toward the object, light narrowing on surface detail, then deliberate pull back revealing full scale. Do NOT use a wide pull-back from the start.

CLAUSES 2–N — SUBJECT ACTION:
Every clause must contain an active verb describing new physical motion, state change, or reaction. Forbidden as standalone clauses:
- Static positions: "CHARACTER[x] stands ready" ← zero motion
- Emotional states: "eyes locked", "confident expression" ← not visible motion
- Atmospheric summaries: "tension mounts", "silence reigns" ← abstract

FILLING 7s AND 10s SCENES — once character hand actions are spent, fill remaining clauses with CONCRETE ENVIRONMENTAL EVENTS:
ALLOWED: "a rock breaks loose and tumbles past the lens", "the water darkens as sediment clouds the frame", "a shaft of light above narrows and disappears", "the torch beam dims and stabilizes", "bubbles thin out as depth increases", "the cave wall texture shifts from smooth to jagged stone"
FORBIDDEN: "tension fills the space", "silence returns", "the weight of the ocean presses in"
For underwater PAYOFF and FLOATING scenes, fill from this pool:
"a slow cold current shifts the particle cloud across the torch beam", "a single bubble rises from the regulator and expands as it climbs", "the torchlight catches a crystal vein inside the stone and glints", "a tiny fish crosses briefly through the beam and vanishes", "fine silt on the floor stirs gently and settles back down", "a stalactite tip catches the torch and glints sharply", "the regulator hiss deepens as depth pressure settles", "distant rock face shifts from smooth to crystalline as light sweeps across"
For TREASURE ROOM / DISCOVERY ROOM payoff scenes, fill from this pool:
"gold dust settles slowly across the nearest crate edge", "the torch beam scans right revealing a second row of crates deeper in shadow", "a piece of rotted wood from the crate rim breaks free and drifts upward", "a gold bar face catches the torch at a sharper angle and glints brighter", "fine gold particles drift through the beam from a disturbed crate nearby", "a reflected bloom of gold light spreads across the wall behind the crates", "a rusted nail from the crate corner flakes off and tumbles to the floor", "silt stirs along the base of the nearest crate as the current shifts", "the beam catches an engraving on the bar face and the lettering sharpens into focus"

TWO-CHARACTER SCENES:
When 2+ characters are visible, at least 3 clauses must describe one character physically acting on or responding to the other (contact, dodge, counter, reaction). "keep X in frame" is never interaction.
GOOD (7s fight): "flat static hold on the mat, CHARACTER[a] charges forward arms outstretched, CHARACTER[b] sidesteps one step, CHARACTER[a] swings wide missing by half a meter, CHARACTER[b] watches without expression, CHARACTER[a] regains balance, CHARACTER[b] raises one eyebrow"

ESCALATION SCENES (storyPhase=escalation): each clause is a new discrete physical event. Final clause ends on unresolved micro-tension: a hand that reaches but hasn't landed, a door opening to darkness.

CTA SCENES (storyPhase=cta): final clause creates visual invitation — pull back, both subjects in spatial relation, or character looks toward camera.

SCENE CONTINUITY:
- "Visual handoff from scene N" gives the visual state to connect to.
- Location must stay consistent across adjacent scenes unless explicitly signaled otherwise.

TRANSITION BRIDGE — last clause of videoPrompt:
When "Leads into scene N — opens on: [state]" is present, write the LAST clause as the visual bridge toward that opening state.
- Next scene opens underwater → last clause: hand or body tips forward over the edge, surface rises to fill the frame
- Next scene opens inside room/cave → last clause: character crosses threshold, or opening fills the frame
- If productionProfile forbids transition bridges or asks for hard cuts, obey that visible rule.

videoPrompt EXAMPLES:
GOOD (5s POV descent): "first-person glide downward through open water, a school of yellow fish parts around the lens, bubbles stream upward past the frame, CHARACTER[plongeur] trails along a coral shelf, the seafloor drops away into darker blue, filtered light fades as depth increases"
GOOD (5s POV climax, cave collapsing): "rapid shaking hold inside the chamber, the stone floor cracks and buckles, a chunk of ceiling breaks free and tumbles past, CHARACTER[plongeur] recoils as dust billows outward, a second fissure tears across the far wall, everything tilts as the chamber shifts"
GOOD (10s POV escape): "first-person frantic scramble through the tunnel, CHARACTER[plongeur] grabs a jutting rock and pulls forward, a ceiling block crashes down inches behind the lens, CHARACTER[plongeur] scrapes across rough stone and loses grip, the frame wedges sideways through a narrowing gap, a second collapse shakes the walls on both sides, CHARACTER[plongeur] braces against the shuddering rock face, a chunk of debris hits the lens and the view blurs for a beat, CHARACTER[plongeur] finds the wall again and hauls forward, the exit crack appears ahead rimmed in blue light"
GOOD (10s POV payoff, floating in chamber): "first-person wide drift at chamber center, both hands drift open in the still water, bubbles rise in a slow thin thread from the regulator, torchlight sweeps left across clustered stalactites, CHARACTER[plongeur] tilts the beam upward to trace the cavern ceiling, a particle cloud drifts through the torch and disperses, a cold current shifts the light column slightly left, the beam catches a crystal vein deep in the rock and glints, CHARACTER[plongeur] extends toward the nearest stone surface, fine silt stirs at the base of the wall and settles back down"
${videoFormatRuleBlock}

Return valid JSON only:
{ "scenes": [{ "order": number, "videoPrompt": string }] }`;

	// ── Shared retry wrapper ───────────────────────────────────────────────────
	async function callWithRetry<T>(systemPrompt: string): Promise<T | null> {
		const raw = await generateJsonText({
			systemPrompt,
			userPrompt,
			provider: opts.provider,
			traceGroupId: opts.traceGroupId,
			requestKind: "media_prompts",
			openaiApiKey: opts.openaiApiKey,
			falApiKey: opts.falApiKey,
			anthropicApiKey: opts.anthropicApiKey,
			temperature: 0.5,
			lowQuality: opts.lowQuality ?? false,
			onLog: opts.onLog,
		});
		let parsed = tryParseJson<T>(raw);
		if (!parsed) {
			const retryRaw = await generateJsonText({
				systemPrompt,
				userPrompt: `${userPrompt}\n\nReturn strictly valid JSON only. No markdown fences, no commentary, no text before or after the JSON object.`,
				provider: opts.provider,
				traceGroupId: opts.traceGroupId,
				requestKind: "media_prompts",
				openaiApiKey: opts.openaiApiKey,
				falApiKey: opts.falApiKey,
				anthropicApiKey: opts.anthropicApiKey,
				temperature: 0.2,
				lowQuality: opts.lowQuality ?? false,
				onLog: opts.onLog,
			});
			parsed = tryParseJson<T>(retryRaw);
		}
		return parsed;
	}

	type ImagePayload = {
		scenes?: Array<{ order?: number; imagePrompt?: string }>;
	};
	type VideoPayload = {
		scenes?: Array<{ order?: number; videoPrompt?: string }>;
	};

	// Blueprint is the authoritative source for characterIds
	const blueprintByOrder = new Map(
		opts.sceneBlueprints.map((b) => [b.order, b]),
	);

	if (mode === "image") {
		const imageParsed = await callWithRetry<ImagePayload>(imageSystemPrompt);
		if (!imageParsed?.scenes?.length) return null;

		const imageResults = new Map<number, SceneImagePromptResult>();
		for (const s of imageParsed.scenes) {
			if (typeof s?.order !== "number" || !s.imagePrompt) continue;

			const blueprint = blueprintByOrder.get(s.order);
			const sceneCharacterIds = blueprint?.characterIds ?? [];
			const cleanedImagePrompt =
				normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt;
			const resolvedImagePrompt = resolveCharacterTokens(
				cleanedImagePrompt,
				sceneCharacterIds,
				opts.casting,
				{ isVlog, mode: "image" },
			);

			imageResults.set(s.order, {
				order: s.order,
				imagePrompt: resolvedImagePrompt,
				characterIds:
					sceneCharacterIds.length > 0 ? sceneCharacterIds : undefined,
				imagePromptReady: true,
			});
		}
		return imageResults.size > 0 ? { imageResults } : null;
	}

	const videoParsed = await callWithRetry<VideoPayload>(videoSystemPrompt);
	if (!videoParsed?.scenes?.length) return null;

	const videoResults = new Map<number, SceneVideoPromptResult>();
	for (const s of videoParsed.scenes) {
		if (typeof s?.order !== "number" || !s.videoPrompt) continue;

		const blueprint = blueprintByOrder.get(s.order);
		const sceneCharacterIds = blueprint?.characterIds ?? [];
		const cleanedVideoPrompt =
			normalizeMediaPrompt(s.videoPrompt) ?? s.videoPrompt;
		const resolvedVideoPrompt = resolveCharacterTokens(
			cleanedVideoPrompt,
			sceneCharacterIds,
			opts.casting,
			{
				missingCharacterFallback: "selective-video",
				isVlog,
				mode: "video",
			},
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

		videoResults.set(s.order, {
			order: s.order,
			videoPrompt: resolvedVideoPrompt,
			characterIds:
				sceneCharacterIds.length > 0 ? sceneCharacterIds : undefined,
		});
	}
	return videoResults.size > 0 ? { videoResults } : null;
}

export async function generateSceneImagePrompts(
	opts: SceneMediaPromptsOptions,
): Promise<Map<number, SceneImagePromptResult> | null> {
	const result = await generateSceneMediaPromptParts(opts, "image");
	return result?.imageResults ?? null;
}

export async function generateSceneVideoPrompts(
	opts: SceneMediaPromptsOptions,
): Promise<Map<number, SceneVideoPromptResult> | null> {
	const result = await generateSceneMediaPromptParts(opts, "video");
	return result?.videoResults ?? null;
}
