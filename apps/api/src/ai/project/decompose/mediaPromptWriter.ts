import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	getCharacterPriorityVisualCues,
	promptHasSceneCharacterCoverage,
} from "../prompts/characterPrompting";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import { clampVideoPromptClauses } from "../prompts/scenePromptUtils";
import { normalizeMediaPrompt, tryParseJson } from "./helpers";
import type { SceneBlueprint } from "./quality";
import { VISUAL_STYLE_IMAGE_GRAMMAR } from "./styleGrammar";
import {
	buildMediaPromptStyleGuide,
	HYPERREAL_VISUAL_BASELINE,
} from "./styleGuides";

// ─── Character token resolution ────────────────────────────────────────────────

const CHARACTER_TOKEN_RE = /CHARACTER\[([^\]]+)\]/g;

/**
 * Replaces CHARACTER[id] tokens in a prompt with the canonical visual description
 * from the character profile. If the LLM forgets to use a token for a visible
 * character, injects that character's description as a prefix fallback.
 */
function resolveCharacterTokens(
	prompt: string,
	sceneCharacterIds: string[],
	cast: ProjectCharacterProfile[],
): string {
	if (!sceneCharacterIds.length || !cast.length) return prompt;

	const visibleChars = cast.filter((c) => sceneCharacterIds.includes(c.id));
	if (!visibleChars.length && !cast.length) return prompt;

	// Pre-process quantity prefixes before token resolution so the renderer never sees
	// "Ten red plaid shirt, thick glasses..." — the quantifier ends up in front of the
	// full cue list which breaks subject count parsing.
	// 2→ two tokens (first=full cues, second=cues[0]), 3→ three tokens
	// 4+→ first token + "N-1 identical copies" — avoids ballooning token repetitions.
	const preprocessed = prompt.replace(
		/\b(two|a pair of|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+CHARACTER\[([^\]]+)\]/gi,
		(_, count, id) => {
			const n = ({
				'two': 2, 'a pair of': 2, 'three': 3, 'four': 4, 'five': 5,
				'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11, 'twelve': 12,
			} as Record<string, number>)[count.toLowerCase()] ?? 2;
			if (n === 2) return `CHARACTER[${id}] and another CHARACTER[${id}]`;
			if (n === 3) return `CHARACTER[${id}], another CHARACTER[${id}], and a third CHARACTER[${id}]`;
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
		const cues = getCharacterPriorityVisualCues(char);
		// Cap to 5 cues — enough for renderer identity, avoids "Two CHARACTER[id]" or
		// "fallen CHARACTER[id]" patterns bleeding into a 15-cue wall that breaks subject
		// count and adjective parsing at the renderer.
		const cuesCapped = cues.slice(0, 5);
		// First occurrence: capped description. Repeat: primary identity only to avoid verbosity.
		return count === 1 ? cuesCapped.join(", ") : (cuesCapped[0] ?? id);
	});

	// Fallback: prepend descriptions for characters the LLM didn't token-reference
	const missing = visibleChars.filter(
		(c) =>
			!usedIds.has(c.id) &&
			!promptHasSceneCharacterCoverage({ prompt: resolved, characters: [c] }),
	);
	if (!missing.length) return resolved;

	const prefix = missing
		.map((c) => getCharacterPriorityVisualCues(c).slice(0, 5).join(", "))
		.join(", ");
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
			if (intent === "reveal") return "medium to wide — give the reveal visual space to land";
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

function buildCastDescription(cast: ProjectCharacterProfile[]): string {
	if (!cast.length) return "No named characters.";
	return cast
		.map((c) => {
			const age = c.ageApprox ? ` (${c.ageApprox})` : "";
			const label = c.renderIdentity[0] ?? c.label;
			const traits = getCharacterPriorityVisualCues(c)
				.filter((t) => t !== label)
				.join(", ");
			return `- ${label}${age}: ${traits}`;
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
	if (scene.visualSubject) lines.push(`Subject: ${scene.visualSubject}`);
	if (scene.discoveryPoint) lines.push(`Discovery: ${scene.discoveryPoint}`);
	if (scene.motionBeat) lines.push(`Motion beat: ${scene.motionBeat}`);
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
		lines.push(`Image camera: eye-level daytime vertical smartphone frame, chest-up medium close-up, interviewee slightly turned in three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame, interviewee hands away from the microphone`);
		lines.push(`Video camera: locked handheld street-interview frame, no travel, no push-in, no cutaway, no rear view, only subtle face and mouth movement while the interviewee speaks`);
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
	if (next?.locationAnchor) {
		lines.push(
			`Leads into scene ${next.order} — location: ${next.locationAnchor}`,
		);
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
	const styleGrammar =
		VISUAL_STYLE_IMAGE_GRAMMAR[
			normalizedStyle as keyof typeof VISUAL_STYLE_IMAGE_GRAMMAR
		] ??
		VISUAL_STYLE_IMAGE_GRAMMAR.none ??
		"Hyperreal everyday capture. Natural light, believable color, grounded texture.";
	const styleCameraVocabulary =
		STYLE_CAMERA_VOCABULARY[normalizedStyle] ?? null;

	const castDescription = buildCastDescription(opts.cast);
	const continuityDescription = buildContinuityDescription(opts.continuity);

	const systemPrompt = `You are a ${isStreetInterview ? "raw street-interview smartphone prompt writer" : "hyperreal image and video prompt writer"} for an AI short-form video generator.

LANGUAGE: imagePrompt and videoPrompt must ALWAYS be written in English — mandatory regardless of the narration language. Never use French or any non-English words in prompts. When referencing characters, translate non-English labels to English (e.g. "Père" → "Father", "Mère" → "Mother", "Grand frère" → "older brother", "Petite sœur" → "little sister", "Grand-mère" → "grandmother").

VISUAL REGISTER — This grammar establishes the visual baseline for all scenes. Do NOT copy or repeat it verbatim — it is already applied. Add specific scene content on top.
${styleGrammar}
GLOBAL VISUAL BASELINE:
${HYPERREAL_VISUAL_BASELINE}
${styleCameraVocabulary ? `\nCAMERA VOCABULARY FOR THIS STYLE — Apply this movement grammar to every videoPrompt:\n${styleCameraVocabulary}\n` : ""}
CAST — Character visual descriptions are injected automatically by the backend. Use the token CHARACTER[id] to reference each visible character in imagePrompt and videoPrompt — the backend replaces every token with the full canonical description before sending to the renderer. Do NOT write species, costume, or gear details yourself.
${castDescription}
${continuityDescription ? `\nCONTINUITY\n${continuityDescription}\n` : ""}${opts.consistencyBible ? `\nVISUAL CONSISTENCY BIBLE — This palette, lighting, and texture is already applied as a shared baseline. Do NOT copy or append it into your imagePrompt — it is already there. Add scene-specific content on top.\n${opts.consistencyBible}\n` : ""}
COLOR AND LIGHTING ARC — Use the "Lighting/mood" field per scene to set color temperature, grading, and atmospheric register. Adjacent scenes must share consistent visual tone unless a scene signals an explicit shift.
${buildMediaPromptStyleGuide(normalizedStyle)}

STORY PHASE DIRECTION — Each scene carries a storyPhase that defines its narrative energy. Use it as the primary driver for composition intensity, camera energy, and visual register:
- hook: THUMBNAIL FRAME — this is the image that stops the scroll. The entire premise must be readable in 0.5s with zero context. Dominant subject front-center at maximum contrast with the environment. If the video has opposing sides (characters, worlds, concepts), BOTH must be visible and spatially opposed in this one frame. No atmospheric vagueness, no environmental storytelling — premise first, everything else secondary.
- build: medium composition — subject and environment in spatial relation, spatial context visible, something is about to change but hasn't yet. World is established, tension is latent.
- escalation: compression — tighter than the build scene before it. Reduce background, bring tension elements closer to camera and to each other. The space between opposing elements shrinks. For static-camera styles (absurd, analog_horror): camera never moves but the action INSIDE the frame must be more extreme or committed than the previous scene — escalation lives in the subject, not the frame.
- climax: peak intensity — decisive moment fills the screen, tightest or most intense framing, maximum visual contrast between opposing elements, the action is at its most readable and irreversible.
- cta: release and invitation — medium wide, breathing room, subjects visible in relation to each other, open composition that invites the viewer to respond. The energy drops just enough to feel like an exhale.
- payoff: resolution — wide tableau, complete context visible, figures small against the world, the consequence is readable at a glance. The story is visibly over.

VERTICAL MOBILE FRAMING — All content is displayed in 9:16 portrait format on mobile (TikTok/Reels):
- Place the main subject in the upper or center portion of the vertical frame — never low or cut at the bottom where platform UI overlaps
- The subject must be immediately readable in under 0.5 seconds of scroll — no busy or ambiguous compositions
- Avoid wide horizontal landscapes, symmetrical centered compositions designed for 16:9 — think vertical poster, not cinema frame

CHARACTER TOKEN RULES — Read carefully before writing any prompt:
- Each CHARACTER[id] token resolves to a short comma-separated description. The token is a noun phrase, not a count.
- NEVER place any numeric quantifier ("Two", "Three", "Four"… "Ten") immediately before CHARACTER[id] — the quantifier will prefix the entire injected description and break subject-count parsing at the renderer.
  BAD: "Two CHARACTER[geek] stand side by side" → "Two plaid shirt, thick glasses, ..." — renderer reads "Two plaid shirts"
  BAD: "Ten CHARACTER[geek] in a line" → "Ten red plaid shirt, thick glasses, ..." — completely broken
  GOOD (2): "CHARACTER[geek] and another CHARACTER[geek] face each other"
  GOOD (3): "CHARACTER[geek], another CHARACTER[geek], and a third CHARACTER[geek] huddle together"
  GOOD (4+): "CHARACTER[geek] and nine identical copies stand in a line" — the backend auto-converts quantity prefixes but write it this way yourself for groups of 4 or more
- NEVER place an adjective or participle ("fallen", "wounded", "running") directly before CHARACTER[id] for the same reason.
  BAD: "fallen CHARACTER[geek]" → "fallen plaid shirt, thick glasses, ..." — grammatically broken
  GOOD: "CHARACTER[geek] collapsed on the floor" / "CHARACTER[geek], fallen, face down on the mat"
- NEVER write "keep CHARACTER[id] in frame", "hold CHARACTER[id] in frame", or any camera-operator framing note with a token — the token expands to a full description, producing "keep red plaid shirt, thick glasses, short brown hair... in frame" which is meaningless to the renderer. Write what CHARACTER[id] IS DOING, not where to keep them.
  BAD: "keep CHARACTER[geek] in frame, facing the opponent" → "keep red plaid shirt, thick glasses... in frame, facing the opponent"
  GOOD: "CHARACTER[geek] faces the opponent, both hands raised"
- Place CHARACTER[id] as the grammatical subject or object, never as a modified noun head.

imagePrompt rules:
- Target 50–70 words. Hard max 100 words. Precision beats completeness — pick the 3–4 strongest visual anchors and stop. Do not enumerate every detail exhaustively.
- Structure: [specific subject + action or state], [environment + spatial depth], [light quality], [atmospheric tone]
- "Spatial anchor (opening composition)" is the primary compositional anchor — establish the full environment, subject positions, and scene geometry from this. Stay in this space throughout.
- "Emotional register" is the tone and atmosphere to land on — not a new composition or close-up to cut to
- "Framing register" and "Lighting/mood" are mandatory directing constraints — apply them. Resolve "Framing register" into a visual description — do NOT output the label or value literally ("medium tight", "tight shot", etc.); instead describe what it means spatially (e.g. "figures small against the rubble, the full room visible").
- Capture one frozen ${isStreetInterview ? "raw vertical phone interview frame" : "hyperreal captured frame"} — no motion, no time passing described
- CATASTROPHE / DESTRUCTION scenes: use the recommended shot size (wide or medium) to show the full room or environment — never close in on faces as the primary subject; shocked expressions are secondary detail
- Do NOT copy field labels ("Spatial anchor:", "Emotional register:", "Lighting/mood:", "Recommended shot size:", "Image camera:") into your output — resolve them into natural prose
- Do NOT write editorial or interpretive statements ("the absence is palpable", "paralyzed by", "overwhelmed by the weight of"). Only describe what is visually present in the frame.
- Favor phone-camera plausibility, believable everyday color, and physical texture over glossy film-still beauty.
- For each character in 'Characters visible', place their CHARACTER[id] token in the imagePrompt at the natural subject position. The backend resolves the token to the full canonical description.
- Do NOT write species, clothing, or appearance details — the token handles it.
- When multiple different characters appear, anchor each one spatially before describing the action: "CHARACTER[a] in the foreground facing CHARACTER[b] at the far end" — never let their resolved descriptions run together in a single comma list.
- BAD imagePrompt: "the tiger and gorilla fight in the cage" — no tokens, renderer gets no identity
- GOOD imagePrompt: "CHARACTER[tigre] faces CHARACTER[gorille] at the cage center, CHARACTER[arbitre] between them near the side bars"
- For a character in the background: "CHARACTER[tigre] in the foreground, CHARACTER[arbitre] visible near the cage edge"
- HOOK SCENES (storyPhase=hook): write the imagePrompt as a thumbnail brief — the single most striking visual in the entire video. The premise must be visible at a glance: if it is a clash, both sides must be in frame and spatially opposed; if it is an absurd premise, the most ridiculous element must be front-center; if it is a dramatic setup, the scale or threat must be immediately legible. No establishing shot logic — the hook IS the reveal.
- ESCALATION SCENES (storyPhase=escalation): each imagePrompt should feel spatially tighter than the build scenes that preceded it. Compress the environment, bring subjects closer to camera, reduce background fill. The visual tension between elements should be physically closer and more intense. For absurd: same flat static frame, but the action inside must be more committed and extreme than the previous scene.
${
	isStreetInterview
		? `- STREET INTERVIEW ONLY: default to chest-up medium close-up, slight three-quarter angle, face and shoulders visible, interviewer-held microphone entering from the lower side or edge of frame.
- STREET INTERVIEW ONLY: the story being told may be night or metro, but the interview image itself must be recorded in calm daytime, in an ordinary public place. Do not depict the incident as a reenactment.
- STREET INTERVIEW ONLY: the interviewee never holds or grips the microphone; keep her hands natural, on a bag strap, relaxed, or out of frame.
- STREET INTERVIEW ONLY: use casual stylish clothes, composed expressive face, natural attractiveness, imperfect daylight, realistic skin texture, phone-camera realism.
- STREET INTERVIEW ONLY: do not use cinematic, dramatic, golden-hour, night street, cold thriller lighting, frightened face, film still, beauty filter, glossy portrait, perfect skin, stylized bokeh, wide tableau, rear view, or walking-away imagery.`
		: ""
}

videoPrompt rules:
- English only — strictly comma-separated clauses, no capital letters mid-stream, no periods, no complete sentences

TEMPORAL SEQUENCE — the most important rule:
Each clause is approximately one second of visible change. Clauses are SEQUENTIAL, not simultaneous. Clause 2 happens AFTER clause 1 ends. Before writing each clause ask: "What NEW thing has changed that was not true one second ago?" If the answer is "nothing", replace the clause with something that changes.
- 5s: 5–6 clauses. 7s: 6–8 clauses. 10s: 8–10 clauses.
- Clause 1 is always the camera register — one clause, nothing else.
- Clauses 2–N are subject motion, each one a new event. No clause repeats or restates a previous one in different words.

CLAUSE 1 — CAMERA REGISTER:
Set the camera mode for this beat using the style camera vocabulary and the scene storyPhase. One clause only. Examples:
- absurd/static-camera styles: "flat static observational hold on [location]" — then the camera NEVER moves; all remaining clauses are subject action inside the fixed frame
- historical/documentary: "slow measured pan across [subject]" or "deliberate hold on [subject]"
- hook/action: "tight hold on [subject]" or "fast push in toward [subject]"
Do NOT repeat "camera holds" as a later clause — it is implied by the first. Do NOT write "keep CHARACTER[id] in frame" at any point.

HOOK OVERRIDE — storyPhase=hook ignores style camera vocabulary:
For hook scenes, the style camera vocabulary (slow pan, deliberate hold, gentle drift, etc.) is suspended. The hook MUST stop the scroll — use a tight hold or a fast push in regardless of style. "slow deliberate push in" is a documentary opener, not a hook. Use: "tight locked hold on [subject]", "fast push in toward [subject]", or "wide explosive reveal pulling out from [subject]".

CLAUSES 2–N — SUBJECT ACTION:
Every clause must contain an active verb describing physical motion, state change, or reaction. Forbidden as standalone clauses:
- Static positions: "CHARACTER[x] stands ready", "CHARACTER[x] is present", "both figures face each other" ← zero motion
- Emotional states: "eyes locked", "confident expression", "tense atmosphere" ← not visible motion
- Atmospheric summaries: "tension mounts", "silence reigns", "energy is intense" ← abstract, not filmable

TWO-CHARACTER SCENES:
When 2+ characters are visible, at least 3 clauses must describe one character physically acting on or responding to the other (contact, dodge, counter, reaction, block, stumble). Parallel solo descriptions are not interaction.
BAD: "CHARACTER[a] stands on the left, CHARACTER[b] stands on the right, both face forward, neither moves" ← 4 static clauses
GOOD (7s): "flat static hold on the mat, CHARACTER[a] steps forward arms out, CHARACTER[b] sidesteps without reacting, CHARACTER[a] swings wide missing completely, CHARACTER[b] brushes the arm away, CHARACTER[a] stumbles off-balance, CHARACTER[b] returns to center stance"

ESCALATION SCENES (storyPhase=escalation): each clause must be a new discrete physical event — no atmospheric filler. The final clause ends on unresolved micro-tension: a hand that reaches but hasn't landed, a door opening to darkness, a character stopping unexpectedly.

CTA SCENES (storyPhase=cta): the final clause must create visual invitation space — pull back slightly, put both (or all) visible subjects in spatial relation to each other, or have a character look toward camera. Do NOT close on a single character's micro-gesture. The last frame should feel like an exhale that invites the viewer to respond.
GOOD last clause (cta): "CHARACTER[a] and CHARACTER[b] both look toward camera, the empty course behind them" or "camera pulls to medium wide as both figures turn toward the starting line"
BAD last clause (cta): "CHARACTER[escargot] extends antenna then retracts it" ← closes on a private gesture with no invitation

- Animate only what is visible in imagePrompt — no new objects, characters, or locations
- Use "Motion pivot" as the physical shift that happens inside the clip
- No meta-directing phrases ("carry the viewer", "land the hook", "readable beat", "next beat")
- Favor captured-reality motion: natural weight, real pacing, smartphone-grade realism
- For each visible character, use CHARACTER[id] whenever you reference them — the backend replaces it with the full description. Do NOT write species or costume details.
- Each CHARACTER[id] token must be followed immediately by a verb or active participle — NEVER by a comma. Token + comma fuses the description with the next adjective into an unreadable word salad.
  BAD: "CHARACTER[geek], hands raised, facing forward" → "plaid shirt, glasses, hands raised, facing forward" — broken
  GOOD: "CHARACTER[geek] raises both hands, faces forward"
  BAD: "CHARACTER[champion], motionless, watching" → broken
  GOOD: "CHARACTER[champion] stands motionless, watches"
- CATASTROPHE / DESTRUCTION scenes: animate the environment first — collapsing architecture, flying objects, dust, smoke, fire. For characters, use partial physical anchors (a hand gripping a beam, boots on broken tiles) — not summary descriptions ("figures frozen", "silhouettes suspended")
${
	isStreetInterview
		? `- STREET INTERVIEW ONLY: first clause must keep the frame locked as a handheld phone interview; no push-in, dolly, orbit, lateral move, cutaway, rear view, walking, turning away, stepping away, or object-reveal action.
- STREET INTERVIEW ONLY: animate only mouth movement, blinking, breathing, small head nods, small facial emotion, tiny microphone movement, and minimal handheld micro-shake.
- STREET INTERVIEW ONLY: never ask for captions, subtitles, text overlays, or burned-in text inside the generated clip.`
		: ""
}

videoPrompt EXAMPLES:
BAD (7s): "medium hold as CHARACTER[a] clings to CHARACTER[b], black shorts visible" ← 2 clauses for 7s, zero sequential action
BAD (7s): "tight static hold, CHARACTER[a] stands facing CHARACTER[b], both looking at each other, arms at sides, eyes locked, tension between them, nobody moves" ← 7 static state descriptions, nothing changes
GOOD (7s fight, absurd): "flat static hold on the mat, CHARACTER[a] charges forward arms outstretched, CHARACTER[b] sidesteps one step, CHARACTER[a] swings wide missing by half a meter, CHARACTER[b] watches without changing expression, CHARACTER[a] regains balance slowly, CHARACTER[b] raises one eyebrow"
GOOD (7s escalation, historical): "slow measured push in toward the gates, soldiers tighten formation behind the wall, an arrow strikes the timber above the gate, a second volley lands closer, dust rises along the parapet, an officer raises one hand to signal hold, the gate shudders from below"
BAD: "camera pushes in, The family appears frozen in shock, debris floats mid-air, The environment is chaotic and disoriented" ← capitals + abstract summaries
GOOD: "camera pushes in tightly, walls buckle inward, ceramic bowls tumble and shatter, dust billows through shattered beams, a hand reaches through the smoke, ash settles across the floor"

SCENE CONTINUITY:
- "Visual handoff from scene N" gives the visual state to connect to
- Location must stay consistent across adjacent scenes unless explicitly signaled otherwise
- Ending register of one scene should lead into the opening of the next

CHARACTER PRESENCE:
- For every ID in 'Characters visible', place CHARACTER[id] in both imagePrompt and videoPrompt — do not silently drop visible characters
- If 'Characters visible' is empty (atmospheric shot), do not use any CHARACTER[id] tokens
- Do NOT write appearance details for characters — use CHARACTER[id] and let the backend inject the description

Return valid JSON only:
{ "scenes": [{ "order": number, "imagePrompt": string, "videoPrompt": string }] }`;

	const sceneContext = opts.sceneBlueprints
		.map((scene, i) =>
			buildSceneInput(
				scene,
				opts.sceneBlueprints[i - 1],
				opts.sceneBlueprints[i + 1],
				opts.visualStyle,
				opts.cast,
			),
		)
		.join("\n\n");
	const userPrompt = `Original creative brief (must preserve the specific weird, social, local, or story details when they are scene-relevant):
${opts.sourcePrompt}

Scene packages:
${sceneContext}`;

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

	type MediaPromptsPayload = {
		scenes?: Array<{
			order?: number;
			imagePrompt?: string;
			videoPrompt?: string;
		}>;
	};
	let parsed = tryParseJson<MediaPromptsPayload>(raw);

	if (!parsed?.scenes?.length) {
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
		parsed = tryParseJson<MediaPromptsPayload>(retryRaw);
	}

	if (!parsed?.scenes?.length) return null;

	// Blueprint is the authoritative source for characterIds — the media prompt LLM can forget
	// to include IDs in its output, but the scene writer already decided who is in each scene.
	const blueprintByOrder = new Map(
		opts.sceneBlueprints.map((b) => [b.order, b]),
	);

	const result = new Map<number, MediaPromptResult>();
	for (const s of parsed.scenes) {
		if (typeof s?.order !== "number" || !s.imagePrompt || !s.videoPrompt)
			continue;
		const blueprint = blueprintByOrder.get(s.order);
		const sceneCharacterIds = blueprint?.characterIds ?? [];
		const rawImagePrompt = normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt;
		const rawVideoPrompt = normalizeMediaPrompt(s.videoPrompt) ?? s.videoPrompt;
		// Clamp BEFORE token resolution: CHARACTER[id] expands to 4-5 comma-separated cues,
		// so measuring clause count after resolve inflates the count and cuts real action beats.
		const clampedVideoPrompt =
			clampVideoPromptClauses(rawVideoPrompt, blueprint?.duration ?? 7) ?? rawVideoPrompt;
		result.set(s.order, {
			order: s.order,
			imagePrompt: resolveCharacterTokens(
				rawImagePrompt,
				sceneCharacterIds,
				opts.cast,
			),
			videoPrompt: resolveCharacterTokens(
				clampedVideoPrompt,
				sceneCharacterIds,
				opts.cast,
			),
			characterIds:
				sceneCharacterIds.length > 0 ? sceneCharacterIds : undefined,
			imagePromptReady: true,
		});
	}
	return result.size > 0 ? result : null;
}
