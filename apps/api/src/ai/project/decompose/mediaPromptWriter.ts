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
import { normalizeMediaPrompt, tryParseJson } from "./helpers";
import type { SceneBlueprint } from "./quality";
import {
	buildMediaPromptStyleGuide,
	HYPERREAL_VISUAL_BASELINE,
} from "./styleGuides";
import { VISUAL_STYLE_IMAGE_GRAMMAR } from "./styleGrammar";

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

	const usedIds = new Set<string>();
	const usageCount = new Map<string, number>();
	const resolved = prompt.replace(CHARACTER_TOKEN_RE, (_, id: string) => {
		// Resolve against full cast — if the LLM references a character not in the scene's
		// characterIds, still expand the token rather than letting it reach the renderer literally.
		const char = cast.find((c) => c.id === id);
		if (!char) return "";
		usedIds.add(id);
		const count = (usageCount.get(id) ?? 0) + 1;
		usageCount.set(id, count);
		const cues = getCharacterPriorityVisualCues(char);
		// First occurrence: full description. Repeat: primary identity only to avoid verbosity.
		return count === 1 ? cues.join(", ") : (cues[0] ?? id);
	});

	// Fallback: prepend descriptions for characters the LLM didn't token-reference
	const missing = visibleChars.filter(
		(c) => !usedIds.has(c.id) && !promptHasSceneCharacterCoverage({ prompt: resolved, characters: [c] }),
	);
	if (!missing.length) return resolved;

	const prefix = missing.map((c) => getCharacterPriorityVisualCues(c).join(", ")).join(", ");
	return `${prefix}, ${resolved}`;
}

// ─── Camera direction maps ─────────────────────────────────────────────────────

const VIDEO_CAMERA_BY_TRANSITION: Partial<Record<string, string>> = {
	approach:
		"slow push forward toward the establishing element, camera closing in with intention",
	enter:
		"forward-moving shot crossing into the space, camera passes the threshold",
	observe:
		"steady observational hold with subtle rack focus or gentle zoom revealing the key detail",
	discover: "over-the-shoulder wide shot, subjects facing the discovered scene",
	escalate: "tightening push in, frame compresses toward the point of tension",
	reveal: "slow lateral or pull-back reveal",
	payoff: "backs to camera, hold steady on the final beat",
};

const IMAGE_CAMERA_BY_TRANSITION: Partial<Record<string, string>> = {
	approach:
		"frontal composition closing in, angle compressing toward the focal element",
	enter:
		"threshold composition, camera positioned just inside the space at the crossing point",
	observe:
		"neutral observational angle, slight depth of field separating subject from background",
	discover:
		"rear view, over-the-shoulder composition, subjects facing the discovered scene",
	escalate:
		"low angle or compressed telephoto, tension rising through spatial tightening",
	reveal:
		"partial occlusion or frame-edge crop with key element entering the shot",
	payoff: "rear view, backs to camera",
};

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
			const traits = getCharacterPriorityVisualCues(c).filter((t) => t !== label).join(", ");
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
		.map((c) => `CHARACTER[${c.id}] → ${getCharacterPriorityVisualCues(c).join(", ")}`)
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

function buildShotSizeHint(
	intent: string,
	duration: SceneDurationOption,
	visualStyle?: VideoVisualStyle,
): string {
	if (normalizeVideoVisualStyle(visualStyle) === "street_interview") {
		return "chest-up medium close-up — close street interview framing, face and microphone readable";
	}

	switch (intent) {
		case "hook":
			return duration === 3
				? "tight — single striking element, legible in under 3 seconds"
				: duration === 5
					? "medium or tight — immediately readable on mobile"
					: "medium wide — hook the space and the subject together";
		case "setup":
			return "medium establishing — show environment and subject in spatial relation";
		case "development":
			return duration === 10
				? "medium wide — space to breathe, let the environment support the beat"
				: "medium shot";
		case "escalation":
			return "medium tight — spatial compression, pressure increasing toward the center";
		case "reveal":
			return "medium to wide — give the reveal visual space to land";
		case "climax":
			return "tight or medium tight — maximum intensity, compressed frame";
		case "payoff":
			return "wide — full tableau, complete context visible, figures small against the world";
		default:
			return "medium shot";
	}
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
	const lines: string[] = [
		`Scene ${scene.order} (${scene.duration}s, intent: ${scene.intent}, transition: ${scene.transitionType ?? "observe"}):`,
	];
	if (scene.storyboardBrief) lines.push(`Story beat: ${scene.storyboardBrief}`);
	if (scene.narration) lines.push(`Narration: "${scene.narration}"`);
	if (scene.visualSubject) lines.push(`Subject: ${scene.visualSubject}`);
	if (scene.discoveryPoint) lines.push(`Discovery: ${scene.discoveryPoint}`);
	if (scene.motionBeat) lines.push(`Motion beat: ${scene.motionBeat}`);
	if (scene.locationAnchor) lines.push(`Location: ${scene.locationAnchor}`);
	if (scene.ambience) lines.push(`Lighting/mood: ${scene.ambience}`);
	lines.push(
		`Recommended shot size: ${buildShotSizeHint(scene.intent, scene.duration, visualStyle)}`,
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
	const transitionKey = scene.transitionType?.toLowerCase() ?? "";
	const imageCamera = isStreetInterview
		? "eye-level daytime vertical smartphone frame, chest-up medium close-up, interviewee slightly turned in three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame, interviewee hands away from the microphone"
		: IMAGE_CAMERA_BY_TRANSITION[transitionKey];
	const videoCamera = isStreetInterview
		? "locked handheld street-interview frame, no travel, no push-in, no cutaway, no rear view, only subtle face and mouth movement while the interviewee speaks"
		: VIDEO_CAMERA_BY_TRANSITION[transitionKey];
	if (imageCamera) lines.push(`Image camera: ${imageCamera}`);
	if (videoCamera) lines.push(`Video camera: ${videoCamera}`);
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
		lines.push(`Character token lookup (reference only — do not copy into prompts): ${tokenLookup}`);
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

VERTICAL MOBILE FRAMING — All content is displayed in 9:16 portrait format on mobile (TikTok/Reels). Apply these framing principles to every imagePrompt and videoPrompt:
- Place the main subject in the upper or center portion of the vertical frame — never low or cut at the bottom where platform UI overlaps
- The subject must be immediately readable in under 0.5 seconds of scroll — no busy or ambiguous compositions
- For hook scenes (storyPhase=hook): subject fills the frame tightly, front-center, maximum visual impact
- For build/escalation scenes: medium vertical composition, subject clearly separated from background
- For climax scenes: tight crop on the decisive action — compressed, high-intensity framing
- For payoff/cta scenes: looser framing with visual breathing room around the subject
- Avoid wide horizontal landscapes, symmetrical centered compositions designed for 16:9 — think vertical poster, not cinema frame

imagePrompt rules:
- Max 100 words
- Structure: [specific subject + action or state], [environment + spatial depth], [light quality], [atmospheric tone]
- "Spatial anchor (opening composition)" is the primary compositional anchor — establish the full environment, subject positions, and scene geometry from this. Stay in this space throughout.
- "Emotional register" is the tone and atmosphere to land on — not a new composition or close-up to cut to
- "Image camera" gives the required compositional angle — apply it as the shot's foundation
- "Recommended shot size" and "Lighting/mood" are mandatory directing constraints — apply them. Resolve "Recommended shot size" into a visual description — do NOT output the label or value literally ("medium wide shot", "tight shot", etc.); instead describe what it means spatially (e.g. "figures small against the rubble, the full room visible").
- Capture one frozen ${isStreetInterview ? "raw vertical phone interview frame" : "hyperreal captured frame"} — no motion, no time passing described
- CATASTROPHE / DESTRUCTION scenes: use the recommended shot size (wide or medium) to show the full room or environment — never close in on faces as the primary subject; shocked expressions are secondary detail
- Do NOT copy field labels ("Spatial anchor:", "Emotional register:", "Lighting/mood:", "Recommended shot size:", "Image camera:") into your output — resolve them into natural prose
- Do NOT write editorial or interpretive statements ("the absence is palpable", "paralyzed by", "overwhelmed by the weight of"). Only describe what is visually present in the frame.
- Favor phone-camera plausibility, believable everyday color, and physical texture over glossy film-still beauty.
- For each character in 'Characters visible', place their CHARACTER[id] token in the imagePrompt at the natural subject position. The backend resolves the token to the full canonical description.
- Do NOT write species, clothing, or appearance details — the token handles it.
- Make spatial relationships between characters explicit: who faces whom, foreground vs background.
- BAD imagePrompt: "the tiger and gorilla fight in the cage" — no tokens, renderer gets no identity
- GOOD imagePrompt: "CHARACTER[tigre] faces CHARACTER[gorille] at the cage center, CHARACTER[arbitre] between them near the side bars"
- For a character in the background: "CHARACTER[tigre] in the foreground, CHARACTER[arbitre] visible near the cage edge"
${isStreetInterview ? `- STREET INTERVIEW ONLY: default to chest-up medium close-up, slight three-quarter angle, face and shoulders visible, interviewer-held microphone entering from the lower side or edge of frame.
- STREET INTERVIEW ONLY: the story being told may be night or metro, but the interview image itself must be recorded in calm daytime, in an ordinary public place. Do not depict the incident as a reenactment.
- STREET INTERVIEW ONLY: the interviewee never holds or grips the microphone; keep her hands natural, on a bag strap, relaxed, or out of frame.
- STREET INTERVIEW ONLY: use casual stylish clothes, composed expressive face, natural attractiveness, imperfect daylight, realistic skin texture, phone-camera realism.
- STREET INTERVIEW ONLY: do not use cinematic, dramatic, golden-hour, night street, cold thriller lighting, frightened face, film still, beauty filter, glossy portrait, perfect skin, stylized bokeh, wide tableau, rear view, or walking-away imagery.` : ""}

videoPrompt rules:
- English only — strictly comma-separated clauses, no capital letters mid-stream, no periods, no complete sentences
- Every clause must describe a specific visible action, motion, or physical change — no abstract states ("environment is chaotic", "atmosphere is heavy", "silence reigns")
- 5s: aim for 5–6 clauses. 7s: aim for 6–8 clauses. 10s: aim for 8–10 clauses.
- "Video camera" gives the required motion directive — use it as the first or dominant clause
- Animate only what is visible in imagePrompt — no new objects, characters, or locations
- Use "Motion pivot" as the atmospheric or physical shift that happens inside the clip
- No meta-directing phrases ("carry the viewer", "land the hook", "readable beat", "next beat")
- Favor captured-reality motion, documentary credibility, and smartphone-grade realism over elegant cinematic movement.
- For each visible character, use CHARACTER[id] whenever you reference them — the backend replaces it with the full description. Do NOT write species or costume details in videoPrompt either.
- BAD videoPrompt clause: "tiger in red gloves lunges forward" — writes appearance directly
- GOOD videoPrompt clause: "CHARACTER[tigre] lunges forward, muscles coiled"
- CATASTROPHE / DESTRUCTION scenes: animate the environment first — collapsing architecture, flying objects, dust, smoke, fire. For characters, use partial physical anchors in the environment (a hand gripping a beam, a figure moving through debris, boots on broken tiles) — not summary descriptions ("figures frozen", "silhouettes suspended", "family seen as distant shapes")
${isStreetInterview ? `- STREET INTERVIEW ONLY: first clause must keep the frame locked as a handheld phone interview; no push-in, dolly, orbit, lateral move, cutaway, rear view, walking, turning away, stepping away, or object-reveal action.
- STREET INTERVIEW ONLY: animate only mouth movement, blinking, breathing, small head nods, small facial emotion, tiny microphone movement, and minimal handheld micro-shake.
- STREET INTERVIEW ONLY: never ask for captions, subtitles, text overlays, or burned-in text inside the generated clip.` : ""}
- BAD videoPrompt: "camera pushes in, The family appears frozen in shock, debris floats mid-air, The environment is chaotic and disoriented" ← capitals + abstract character summaries
- GOOD videoPrompt: "camera pushes in tightly, walls buckle inward, ceramic bowls tumble and shatter, dust billows through shattered beams, a hand reaches through the smoke, ash settles across the floor"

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
	const blueprintByOrder = new Map(opts.sceneBlueprints.map((b) => [b.order, b]));

	const result = new Map<number, MediaPromptResult>();
	for (const s of parsed.scenes) {
		if (typeof s?.order !== "number" || !s.imagePrompt || !s.videoPrompt)
			continue;
		const blueprint = blueprintByOrder.get(s.order);
		const sceneCharacterIds = blueprint?.characterIds ?? [];
		const rawImagePrompt = normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt;
		const rawVideoPrompt = normalizeMediaPrompt(s.videoPrompt) ?? s.videoPrompt;
		result.set(s.order, {
			order: s.order,
			imagePrompt: resolveCharacterTokens(rawImagePrompt, sceneCharacterIds, opts.cast),
			videoPrompt: resolveCharacterTokens(rawVideoPrompt, sceneCharacterIds, opts.cast),
			characterIds: sceneCharacterIds.length > 0 ? sceneCharacterIds : undefined,
			imagePromptReady: true,
		});
	}
	return result.size > 0 ? result : null;
}
