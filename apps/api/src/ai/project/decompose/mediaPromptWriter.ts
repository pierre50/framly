import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	getCharacterPriorityVisualCues,
	promptMentionsCharacter,
	promptHasSceneCharacterCoverage,
} from "../prompts/characterPrompting";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import { normalizeMediaPrompt, tryParseJson } from "./helpers";
import {
	fixBodyPartDoubling,
	removeAbstractPhrases,
	validateClauseCount,
} from "./mediaPromptPostProcess";
import type { SceneBlueprint } from "./quality";
import { VISUAL_STYLE_IMAGE_GRAMMAR } from "./styleGrammar";
import { HYPERREAL_VISUAL_BASELINE } from "./styleGuides";
import {
	buildBriefAnalysisDirectionInstruction,
	isVlogBrief,
} from "./briefAnalysisGuidance";

// ─── Character token resolution ────────────────────────────────────────────────

const CHARACTER_TOKEN_RE = /CHARACTER\[([^\]]+)\]/g;
const NON_STANDARD_CHARACTER_RE =
	/\b(anthropomorphic|animal|tiger|lion|bear|wolf|fox|cat|dog|horse|shark|dinosaur|dragon|creature|monster|alien|robot|android|cyborg|giant|tiny|miniature|hybrid|mutant|mascot|puppet|skeleton|statue|pov)\b/i;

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
	options?: { compact?: boolean; isVlog?: boolean },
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
		return buildResolvedCharacterDescription(params.character);
	}

	if (promptMentionsCharacter(params.prompt, params.character)) {
		return buildResolvedCharacterDescription(params.character, {
			compact: true,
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
	cast: ProjectCharacterProfile[],
	options?: {
		missingCharacterFallback?: "all" | "selective-video";
		isVlog?: boolean;
	},
): string {
	if (!sceneCharacterIds.length || !cast.length) return prompt;

	const visibleChars = cast.filter((c) => sceneCharacterIds.includes(c.id));
	if (!visibleChars.length && !cast.length) return prompt;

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
		// Resolve against full cast — if the LLM references a character not in the scene's
		// characterIds, still expand the token rather than letting it reach the renderer literally.
		const char = cast.find((c) => c.id === id);
		if (!char) return "";
		usedIds.add(id);
		const count = (usageCount.get(id) ?? 0) + 1;
		usageCount.set(id, count);
		// First occurrence: stable character handle + a few visual anchors. Repeat:
		// character handle only, so dense identity stays subordinate to the scene action.
		return count === 1
			? buildResolvedCharacterDescription(char, { isVlog: options?.isVlog })
			: buildResolvedCharacterDescription(char, { compact: true });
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

// Camera grammar is owned by STYLE_CAMERA_VOCABULARY (style-level) and cameraFeel
// (scene-level, from the sceneWriter). No per-transition camera maps — they conflict
// with the style vocabulary and over-prescribe at the wrong granularity.
// Framing is driven by storyPhase so the LLM knows the narrative energy of each scene.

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

const STYLE_CAMERA_VOCABULARY: Partial<Record<string, string>> = {
	// ── Grounded / observational ──────────────────────────────────────────────
	historical:
		"slow witnessed pan or measured hold — camera observes without dramatizing, static depth-rich compositions, period environment and material culture fill the frame",
	science:
		"deliberate push in toward the mechanism or subject — rack focus reveals process detail, controlled clinical movement, nothing decorative",
	documentary:
		"grounded observational — tripod or gentle handheld, follow the action without adding drama",
	construction:
		"grounded wide hold then purposeful push in toward the material — camera moves with the work, not around it, industrial and direct",

	// ── Transformation / reveal ───────────────────────────────────────────────
	before_after:
		"fixed anchor frame held through the transition — minimal camera movement so the state contrast reads clearly",
	restoration:
		"slow intimate push in on the object — gentle rack focus between worn surface and repaired detail, close and unhurried",
	makeover:
		"controlled lateral reveal moving toward the after state — clean deliberate movement, confident hold that lets the transformation land",

	// ── Speculative / conceptual ──────────────────────────────────────────────
	what_if:
		"slow exploratory drift through the impossible space — wide lateral, the camera moves as if discovering what shouldn't exist",
	mashup:
		"energetic lateral passes capturing the collision — fast enough to feel the clash, slow enough to read both registers",
	absurd:
		"flat static observational hold — the absurdity plays out inside the frame, the camera does not react, no dramatic push or tilt",

	// ── Body / mind ───────────────────────────────────────────────────────────
	body: "slow deliberate push in on physical detail — handheld intimacy, close to texture and muscle, visceral and direct",
	mental:
		"slow unmotivated drift through subjective space — gravity feels optional, gentle disorientation without vertigo",
	pov: "first-person direct — the camera IS the viewer, no detachment, immediate and visceral",

	// ── Aesthetic / atmospheric ───────────────────────────────────────────────
	dreamcore:
		"extremely slow drift — barely perceptible parallax, the world floats",
	liminal:
		"slow uneasy glide — fluorescent stillness, no rush, spatial disorientation emphasized",
	weirdcore:
		"unstable framing — symbolic background motion, the world feels wrong but internally coherent",
	ps2: "simple readable drift through foggy 3D space — nostalgic emptiness, uncanny level geometry",
	editorial:
		"controlled intentional reveal around the subject — premium pacing, sculpt the frame like a fashion film",
	disposable_film:
		"loose handheld energy — slight shake, natural reframe, authentic candid movement",
	street_interview:
		"locked handheld smartphone interview recorded in daytime — chest-up medium close-up, eye-level, slight three-quarter angle, interviewer-held microphone entering near the mouth from the lower edge or side of frame, interviewee never holds the microphone, only tiny phone micro-shake, blinking, breathing, small head movement and mouth movement, no push in, no dolly, no orbit, no cutaway, no walking, no rear view, no nighttime reenactment",
	analog_horror:
		"static holds and micro-glitch movements — surveillance stillness, dread through inaction",
	archive_vhs:
		"recovered-tape energy — slight broadcast imperfection, documentary authenticity, real archived feel",
};

// ─── Context builders ─────────────────────────────────────────────────────────

function buildCastDescription(
	cast: ProjectCharacterProfile[],
	options?: { isVlog?: boolean },
): string {
	if (!cast.length) return "No named characters.";
	return cast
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
	cast: ProjectCharacterProfile[];
}): string | null {
	if (!params.scene.characterIds.length || !params.cast.length) return null;

	const visibleCharacters = params.cast.filter((character) =>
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
	visualStyle: VideoVisualStyle,
	cast: ProjectCharacterProfile[],
	language: ProjectLanguage,
	isVlog: boolean,
): string {
	const isStreetInterview =
		normalizeVideoVisualStyle(visualStyle) === "street_interview";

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
	if (scene.motionBeat && !isStreetInterview) {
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
	// street_interview locks the camera frame hard — all other styles own their
	// camera grammar through STYLE_CAMERA_VOCABULARY in the system prompt.
	if (isStreetInterview) {
		lines.push(
			`Image camera: eye-level daytime vertical smartphone frame, chest-up medium close-up, interviewee slightly turned in three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame, interviewee hands away from the microphone`,
		);
		lines.push(
			`Video camera: locked handheld street-interview frame, no travel, no push-in, no cutaway, no rear view, only subtle face and mouth movement while the interviewee speaks`,
		);
	}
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
	const tokenLookup = buildVisibleCharacterTokenLookup({ scene, cast });
	if (tokenLookup) {
		lines.push(
			`Character token lookup (reference only — do not copy into prompts): ${tokenLookup}`,
		);
	}
	// Form lock — gives the LLM the primary form label so it writes form-consistent action verbs.
	// Critical for non-standard morphologies (anthropomorphic animals, hybrids): the video generation
	// model needs action verbs like "rises upright on two legs" embedded in each clause, not just
	// the expanded token description, to prevent visual form drift across clips.
	const visibleChars = cast.filter((c) => scene.characterIds.includes(c.id));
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

export interface MediaPromptResult {
	order: number;
	imagePrompt: string;
	videoPrompt: string;
	characterIds?: string[];
	imagePromptReady: true;
}

export interface SceneMediaPromptsOptions {
	sceneBlueprints: SceneBlueprint[];
	sourcePrompt: string;
	visualStyle: VideoVisualStyle;
	template: VideoTemplate;
	language: ProjectLanguage;
	cast: ProjectCharacterProfile[];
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

export async function generateSceneMediaPrompts(
	opts: SceneMediaPromptsOptions,
): Promise<Map<number, MediaPromptResult> | null> {
	const normalizedStyle = normalizeVideoVisualStyle(opts.visualStyle);
	const isStreetInterview = normalizedStyle === "street_interview";
	const isVlog = isVlogBrief(opts.briefAnalysis);
	const briefAnalysisInstruction = buildBriefAnalysisDirectionInstruction(
		opts.briefAnalysis,
	);
	const styleGrammar =
		VISUAL_STYLE_IMAGE_GRAMMAR[
			normalizedStyle as keyof typeof VISUAL_STYLE_IMAGE_GRAMMAR
		] ??
		VISUAL_STYLE_IMAGE_GRAMMAR.none ??
		"Hyperreal everyday capture. Natural light, believable color, grounded texture.";
	const styleCameraVocabulary =
		STYLE_CAMERA_VOCABULARY[normalizedStyle] ?? null;

	const castDescription = buildCastDescription(opts.cast, { isVlog });
	const continuityDescription = buildContinuityDescription(opts.continuity);

	// Scene context is shared between both LLM calls
	const sceneContext = opts.sceneBlueprints
		.map((scene, i) =>
			buildSceneInput(
				scene,
				opts.sceneBlueprints[i - 1],
				opts.sceneBlueprints[i + 1],
				opts.visualStyle,
				opts.cast,
				opts.language,
				isVlog,
			),
		)
		.join("\n\n");

	const userPrompt = `Original creative brief (must preserve the specific weird, social, local, or story details when they are scene-relevant):
${opts.sourcePrompt}

Scene packages:
${sceneContext}`;

	const castBlock = `CAST — Character visual descriptions are injected automatically by the backend. Use the token CHARACTER[id] to reference each visible character — the backend replaces every token with the full canonical description before sending to the renderer. Do NOT write species, costume, or gear details yourself.
${castDescription}`;

	const continuityBlock = continuityDescription
		? `CONTINUITY\n${continuityDescription}`
		: "";

	const promptWriterRole = isStreetInterview
		? "raw street-interview smartphone prompt writer"
		: isVlog
			? "real vertical phone-vlog prompt writer"
			: "hyperreal image prompt writer";

	// ── IMAGE SYSTEM PROMPT ────────────────────────────────────────────────────
	const imageSystemPrompt = `You are a ${promptWriterRole} for an AI short-form video generator. Your only output is imagePrompt — one frozen first-frame per scene.

LANGUAGE: imagePrompt must ALWAYS be written in English — mandatory regardless of narration language. Never use French or any non-English words. When referencing characters, translate non-English labels to English (e.g. "Père" → "Father", "Mère" → "Mother", "Grand frère" → "older brother").

VISUAL REGISTER — This grammar establishes the visual baseline. Do NOT copy or repeat it verbatim — add specific scene content on top.
${styleGrammar}
GLOBAL VISUAL BASELINE:
${HYPERREAL_VISUAL_BASELINE}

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

CHARACTER TOKEN RULES:
- NEVER place any numeric quantifier immediately before CHARACTER[id] — it prefixes the full description and breaks parsing.
  BAD: "Two CHARACTER[geek] stand side by side" → GOOD: "CHARACTER[geek] and another CHARACTER[geek] face each other"
- NEVER place an adjective or participle directly before CHARACTER[id].
  BAD: "fallen CHARACTER[geek]" → GOOD: "CHARACTER[geek], fallen, face down"
- NEVER write "keep CHARACTER[id] in frame" — expands to noise.
- Place CHARACTER[id] as the grammatical subject or object, never as a modified noun head.
- When multiple characters appear, anchor each one spatially: "CHARACTER[a] in the foreground facing CHARACTER[b] at the far end".

POV-ONLY CHARACTERS:
When a character's render label starts with "POV", only their hand and gear are visible — no full body, no face.
- imagePrompt: anchor the ENVIRONMENT first, then the hand as a foreground element using CHARACTER[id] + verb.
  GOOD: "vast underwater seabed, stone statues looming in blue haze, CHARACTER[plongeur] extends toward the nearest carving, flashlight beam sweeping across eroded stone"
  BAD: "CHARACTER[plongeur] stands before the statues, looking up" ← POV only shows a hand
- NEVER write character appearance — use CHARACTER[id] only. NEVER add "diver", "swimmer", "person", or "figure".
- POV FRAME BOUNDARY — mask, diving mask, helmet, goggles, visor, and any head-worn gear are NEVER visible. Translate:
  "fog on mask" → "slight mist diffusing through the water ahead"
  "torch on helmet" → "torch beam cutting from the viewer's vantage point"
  BAD: "foggy diving mask visible, gloved hands gripping stone"
  GOOD: "narrow stone passage, both gloved hands pressed flat against each wall, torch beam ahead fading into darkness"
- For two-hand scenes, describe the spatial result directly ("both hands pressed against opposite walls") — do not use CHARACTER[id] for both hands.

imagePrompt rules:
- Target 40–55 words. Hard max 75 words. The backend appends a ~20–30 word suffix — leave room. Precision beats completeness.
- Structure: [specific subject + action or state], [environment + spatial depth], [light quality], [atmospheric tone]
- "Spatial anchor (opening composition)" is the primary compositional anchor — establish environment, subject positions, and scene geometry from this.
- "Emotional register" is the tone to land on — not a new composition or close-up to cut to.
- "Framing register" and "Lighting/mood" are mandatory directing constraints. Resolve "Framing register" into a visual description — do NOT output the label literally; describe what it means spatially.
- The imagePrompt IS the first frame (T=0) — depict the OPENING state, after any previous transition has already completed.
  BAD: "first-person glide emerging from the crack into the chamber" — motion, not a frame
  GOOD: "inside the stone chamber, torch beam cutting across a statue silhouette, dust suspended in the water"
- Capture one frozen ${isStreetInterview ? "raw vertical phone interview frame" : "hyperreal captured frame"} — no motion, no time passing described.
- CATASTROPHE/DESTRUCTION: wide or medium to show the full environment — shocked expressions are secondary detail.
- Do NOT copy field labels into your output — resolve them into natural prose.
- Do NOT write editorial or interpretive statements. Only describe what is visually present in the frame.
  FORBIDDEN: "panic rising" → WRITE: "bubbles accelerating upward, fins kicking harder"
  FORBIDDEN: "sense of isolation and risk" → WRITE: "no walls visible beyond the tunnel, blackness past the flashlight edge"
  FORBIDDEN: "awe and disbelief at the [object]" → WRITE: the object itself with texture/scale detail
  FORBIDDEN: "silent confrontation with [abstract]" → WRITE: the physical detail the character faces
  FORBIDDEN: "tension is palpable", "overwhelmed by", "paralyzed by", "wonder fills", "dread settles", "oppressive silence", "heavy with [abstract]", "atmosphere of [abstract]" — replace every one with a physical observable detail.
- VISUAL TEST — before finalizing, test every phrase: "Can an image generator draw this from the description alone?" No object, no material, no color, no spatial position, no physical action = fails. Delete and replace.
  FAILS: "oppressive silence and claustrophobic depth" → "walls 40 cm apart on both sides, ceiling just above the torch beam"
  FAILS: "personal confrontation with the artifact" → "swastika and REICHSBANK 1944 in sharp relief under direct torchlight"
  PASSES: "rust-streaked hull, barnacles on the lower edge, algae trailing from the joints"
- Favor phone-camera plausibility, believable everyday color, physical texture.
- For each character in 'Characters visible', place CHARACTER[id] at the natural subject position.
- Do NOT write species, clothing, or appearance details — the token handles it.
- HOOK SCENES (storyPhase=hook): single most striking visual, premise visible at a glance. No establishing shot logic.
- ESCALATION SCENES (storyPhase=escalation): spatially tighter than build scenes. Compress environment, bring subjects closer to camera.
- PAYOFF OVERRIDE:
  CONSEQUENCE PAYOFF (character/social/narrative): wide tableau, story visibly over, figures small against the world.
  DISCOVERY PAYOFF (specific physical object IS the payoff): medium hold anchored on the DISCOVERY OBJECT filling 30–50% of frame. Exact physical detail: material, texture, scale, lighting. NOT a wide vista.
${
	isStreetInterview
		? `- STREET INTERVIEW: default to chest-up medium close-up, slight three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame.
- STREET INTERVIEW: the interview itself must be recorded in calm daytime in an ordinary public place. Do not depict the incident as a reenactment.
- STREET INTERVIEW: interviewee never holds the microphone; hands natural, on a bag strap, relaxed, or out of frame.
- STREET INTERVIEW: casual stylish clothes, composed expressive face, natural attractiveness, imperfect daylight, realistic skin texture.
- STREET INTERVIEW: do not use cinematic, dramatic, golden-hour, night street, cold thriller lighting, frightened face, film still, wide tableau, rear view, or walking-away imagery.`
		: ""
}
	${
		isVlog
			? `- VLOG IMAGE: first frame must feel like a real vertical phone-vlog frame: arm-length selfie lens, handheld follow, quick reframe, or camera flipped toward the object being shown.
- VLOG IMAGE: if a creator/person is visible, make them the central readable subject facing or near-facing the phone lens, not a detached actor in a scenic tableau.
- VLOG IMAGE: include the local thing they are reacting to when possible: nearby person interrupting, object being pointed at, ignored interaction, awkward social distance, or visible threat/anomaly.
- VLOG IMAGE: use natural indoor/daylight/store/street/car/desk light, casual framing, imperfect crop, and real creator proximity.
- VLOG IMAGE: in selfie/handheld vlog, the phone is the camera viewpoint and should not appear in the frame. Do not show a smartphone in the creator's hand unless this specific scene is a mirror shot, a third-person shot, or another character physically touches/reacts to the device.
- VLOG IMAGE: if cast or source text says the creator "holds a smartphone", interpret that as filming grammar, not a visible prop requirement.
- VLOG IMAGE: do not make it a cinematic still, staged commercial tableau, drone/wide establishing shot, glossy studio setup, or text-overlay social UI.`
			: ""
	}

For each character in 'Characters visible', place CHARACTER[id] in imagePrompt. If 'Characters visible' is empty, use no tokens.

Return valid JSON only:
{ "scenes": [{ "order": number, "imagePrompt": string }] }`;

	// ── VIDEO SYSTEM PROMPT ────────────────────────────────────────────────────
	const videoSystemPrompt = `You are a sequential video prompt writer for an AI short-form video generator. Your only output is videoPrompt — a comma-separated sequence of motion clauses per scene.

	LANGUAGE: videoPrompt motion clauses must be written in English. Spoken dialogue is the only exception: quote the creator's exact Narration in the project language, and quote other characters only in diegetically plausible language/sounds for their world. Keep the prompt comma-separated.
${styleCameraVocabulary ? `\nCAMERA VOCABULARY FOR THIS STYLE — Apply this movement grammar to every videoPrompt:\n${styleCameraVocabulary}\n` : ""}
${castBlock}
${continuityBlock}
${briefAnalysisInstruction}

CHARACTER TOKEN RULES (videoPrompt):
- Every CHARACTER[id] token must be followed immediately by a verb or active participle — NEVER by a comma.
  BAD: "CHARACTER[geek], hands raised, facing forward" → GOOD: "CHARACTER[geek] raises both hands, faces forward"
- NEVER write "keep CHARACTER[id] in frame" — not an action, expands to noise.
- Do NOT write species or costume details — use CHARACTER[id] and let the backend inject the description.

POV-ONLY CHARACTERS (videoPrompt):
When a character's render label starts with "POV", the camera IS the character — only their hand and gear are visible.
- videoPrompt: describe what moves through the frame, with CHARACTER[id] as the hand performing an action.
  GOOD: "first-person glide over the seafloor, CHARACTER[plongeur] sweeps the flashlight left revealing a cavern entrance, bubbles drift upward past the lens"
  BAD: "CHARACTER[plongeur] swims toward the cave and enters" ← treats a hand as a full swimmer
- NEVER write character appearance — use CHARACTER[id] only. NEVER add "diver", "swimmer", "person", "figure".
- CHARACTER[id] and its expanded description DO NOT count as clauses. "CHARACTER[plongeur] reaches" is ONE clause — the verb is the clause.
- Use CHARACTER[id] ONLY for hand-specific actions: reach, grip, touch, push, brush, extend, trace, grab, hold, release, raise, lower, press, pull. For body-level events the hand cannot perform, describe the environment or camera instead.
  BAD: "CHARACTER[pov-diver] breathes shallowly" → GOOD: "breath quickens, mask glass fogs"
  BAD: "CHARACTER[pov-diver] ducks as debris falls" → GOOD: "the frame drops sharply as a rock crashes past the lens"
  BAD: "CHARACTER[pov-diver] descends through water" → GOOD: "descent accelerates, light fades above the lens"
- POV FRAME BOUNDARY — mask, diving mask, helmet, goggles, visor, and any head-worn gear are NEVER visible. Translate:
  "fog on mask" → "slight mist diffusing through the water ahead"
  "torch on helmet" → "torch beam cutting from the viewer's vantage point"
- POV TOKEN SEMANTICS — CHARACTER[id] IS the hand itself. Before writing any clause, mentally substitute the expanded description and read the result:
  FAILING: "CHARACTER[id] with both hands stretched forward" → "right neoprene-gloved hand with both hands" ← physically impossible
  FAILING: "CHARACTER[id] right hand gripping" → "right neoprene-gloved hand right hand" ← doubled body part
  FAILING: "CHARACTER[id] keeps hands motionless" → "right neoprene-gloved hand keeps hands" ← doubled
  VALID: "CHARACTER[id] grips the steel edge" / "CHARACTER[id] sweeps the torch left" / "CHARACTER[id] brushes along the wall"
- TWO-HAND POV SCENES — CHARACTER[id] = the right/dominant hand only. For the left/secondary hand, use renderIdentity[2] directly as a plain noun phrase.
  BAD: "CHARACTER[plongeur] pushes both hands against the walls" ← one token expands to one hand
  GOOD: "CHARACTER[plongeur] presses against the right wall, left neoprene-gloved hand braces the opposite side"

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
- absurd/static-camera: "flat static observational hold on [location]" — camera NEVER moves afterward; all clauses are subject action inside the fixed frame.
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
Exception: absurd style — do NOT write a bridge. Hard cuts are intentional.

	CHARACTER PRESENCE:
- Use CHARACTER[id] in videoPrompt when that character physically acts, reacts, speaks, touches something, or drives the visible motion.
- Do not spend videoPrompt clauses restating ordinary character appearance when the image already shows the person.
- For ordinary vlog creators, use CHARACTER[id] for the first creator action/speaking clause, then use concise pronouns or "the creator" for later ordinary actions so identity does not overpower the motion.
- Always use CHARACTER[id] for characters marked videoIdentityRisk=pov or videoIdentityRisk=fragile_form, and for obvious non-standard bodies (POV hands, anthropomorphic animals, giants, robots, hybrids, creatures, mascots) whenever they act, so the backend can preserve the form.
- If 'Characters visible' is empty, do not use any CHARACTER[id] tokens.

videoPrompt EXAMPLES:
GOOD (5s POV descent): "first-person glide downward through open water, a school of yellow fish parts around the lens, bubbles stream upward past the frame, CHARACTER[plongeur] trails along a coral shelf, the seafloor drops away into darker blue, filtered light fades as depth increases"
GOOD (5s POV climax, cave collapsing): "rapid shaking hold inside the chamber, the stone floor cracks and buckles, a chunk of ceiling breaks free and tumbles past, CHARACTER[plongeur] recoils as dust billows outward, a second fissure tears across the far wall, everything tilts as the chamber shifts"
GOOD (10s POV escape): "first-person frantic scramble through the tunnel, CHARACTER[plongeur] grabs a jutting rock and pulls forward, a ceiling block crashes down inches behind the lens, CHARACTER[plongeur] scrapes across rough stone and loses grip, the frame wedges sideways through a narrowing gap, a second collapse shakes the walls on both sides, CHARACTER[plongeur] braces against the shuddering rock face, a chunk of debris hits the lens and the view blurs for a beat, CHARACTER[plongeur] finds the wall again and hauls forward, the exit crack appears ahead rimmed in blue light"
GOOD (10s POV payoff, floating in chamber): "first-person wide drift at chamber center, both hands drift open in the still water, bubbles rise in a slow thin thread from the regulator, torchlight sweeps left across clustered stalactites, CHARACTER[plongeur] tilts the beam upward to trace the cavern ceiling, a particle cloud drifts through the torch and disperses, a cold current shifts the light column slightly left, the beam catches a crystal vein deep in the rock and glints, CHARACTER[plongeur] extends toward the nearest stone surface, fine silt stirs at the base of the wall and settles back down"
${
	isStreetInterview
		? `- STREET INTERVIEW: first clause keeps the frame locked as a handheld phone interview; no push-in, dolly, orbit, lateral, cutaway, rear view, walking, or turning away.
- STREET INTERVIEW: animate only mouth movement, blinking, breathing, small head nods, minimal handheld micro-shake.
- STREET INTERVIEW: never ask for captions, subtitles, text overlays, or burned-in text.`
		: ""
}
	${
		isVlog
			? `- VLOG VIDEO: first clause must establish handheld phone-vlog camera mode from the image state: "arm-length selfie hold", "handheld phone follow", "mirror selfie hold", "quick phone flip toward...", or "walking handheld hold".
- VLOG VIDEO: use creator-realistic motion only: small steps, lens flip, hand entering frame, pointing, quick reframing, imperfect autofocus, natural micro-shake, casual talking-to-camera mouth movement when relevant.
- VLOG VIDEO: if the scene shows the creator, they look into the lens, speak to the audience, smile, react, point, or move through the space naturally.
- VLOG VIDEO: at least one clause after the camera clause must be a real-time interaction or reaction, not just walking or showing scenery.
- VLOG VIDEO: when Narration is present and the creator is visible, include one clause where the creator turns/looks toward the phone and says the exact quoted Narration while the action continues.
- VLOG VIDEO: in selfie/handheld vlog, the phone is the lens and is not visible. Do not write the creator holding, raising, lowering, pointing, gripping, or protecting a visible smartphone unless the scene is explicitly mirror/third-person or another character physically interacts with the device.
- VLOG VIDEO: if cast or source text says the creator "holds a smartphone", interpret that as filming grammar, not a visible prop requirement.
- VLOG VIDEO: if another person answers, add their reply as a short visible response only when it fits the scene; for historical, prehistoric, fantasy, or non-modern contexts, prefer period-plausible speech, confused sounds, gestures, refusal, pointing, or body language over modern French/English.
- VLOG VIDEO: do not introduce objects, occupations, slang, social behavior, or dialogue from another context. Add only what is directly implied by the original brief, locked storyboard beat, location, era, social situation, or continuity bible.
- GOOD (French project language, local response): "arm-length selfie hold in the muddy street, CHARACTER[creator] turns to the phone and says in French: \\"Ok, je suis vraiment à Paris en 1163…\\", a nearby vendor recoils and answers in rough period speech while pushing the coin back, the creator steps away as the crowd closes in"
- VLOG VIDEO: no cinematic dolly, orbit, drone, crane, slow perfume-ad push-in, staged actor blocking, cutaway montage, text overlays, app UI, likes/comments, or subtitles generated by the provider.`
			: ""
	}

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

	// ── Run both calls in parallel ─────────────────────────────────────────────
	type ImagePayload = {
		scenes?: Array<{ order?: number; imagePrompt?: string }>;
	};
	type VideoPayload = {
		scenes?: Array<{ order?: number; videoPrompt?: string }>;
	};

	const [imageParsed, videoParsed] = await Promise.all([
		callWithRetry<ImagePayload>(imageSystemPrompt),
		callWithRetry<VideoPayload>(videoSystemPrompt),
	]);

	if (!imageParsed?.scenes?.length || !videoParsed?.scenes?.length) return null;

	// Index video results by scene order for O(1) merge
	const videoByOrder = new Map(
		videoParsed.scenes
			.filter(
				(s): s is { order: number; videoPrompt?: string } =>
					typeof s.order === "number",
			)
			.map((s) => [s.order, s.videoPrompt ?? ""]),
	);

	// Blueprint is the authoritative source for characterIds
	const blueprintByOrder = new Map(
		opts.sceneBlueprints.map((b) => [b.order, b]),
	);

	const result = new Map<number, MediaPromptResult>();
	for (const s of imageParsed.scenes) {
		if (typeof s?.order !== "number" || !s.imagePrompt) continue;
		const videoPrompt = videoByOrder.get(s.order);
		if (!videoPrompt) continue;

		const blueprint = blueprintByOrder.get(s.order);
		const sceneCharacterIds = blueprint?.characterIds ?? [];

		const rawImagePrompt = normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt;
		const rawVideoPrompt = normalizeMediaPrompt(videoPrompt) ?? videoPrompt;

		// Pass 1 — pre-resolution: strip abstract non-visual phrases
		const cleanedImagePrompt = removeAbstractPhrases(rawImagePrompt);
		const cleanedVideoPrompt = removeAbstractPhrases(rawVideoPrompt);

		// Pass 2 — token resolution
		const resolvedImagePrompt = resolveCharacterTokens(
			cleanedImagePrompt,
			sceneCharacterIds,
			opts.cast,
			{ isVlog },
		);
		const resolvedVideoPrompt = resolveCharacterTokens(
			cleanedVideoPrompt,
			sceneCharacterIds,
			opts.cast,
			{ missingCharacterFallback: "selective-video", isVlog },
		);

		// Pass 3 — post-resolution: fix body-part doubling introduced by POV token expansion
		const finalImagePrompt = fixBodyPartDoubling(resolvedImagePrompt);
		const finalVideoPrompt = fixBodyPartDoubling(resolvedVideoPrompt);

		// Validate clause count — warn when below minimum for the scene duration
		const clauseWarning = validateClauseCount(
			finalVideoPrompt,
			blueprint?.duration ?? 7,
		);
		if (clauseWarning) {
			console.warn(
				`[mediaPromptWriter] scene ${s.order} ${opts.traceGroupId}: ${clauseWarning}`,
			);
		}

		result.set(s.order, {
			order: s.order,
			imagePrompt: finalImagePrompt,
			videoPrompt: finalVideoPrompt,
			characterIds:
				sceneCharacterIds.length > 0 ? sceneCharacterIds : undefined,
			imagePromptReady: true,
		});
	}
	return result.size > 0 ? result : null;
}
