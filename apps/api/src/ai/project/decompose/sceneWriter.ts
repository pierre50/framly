import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
	type StoryboardSceneBrief,
	type VideoAudioMode,
	type VideoCharacter,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import type { ResolvedCreativeDirectionPlan } from "./creativeDirection";
import {
	buildEmotionalVisualInstruction,
	buildOutputSettingsInstruction,
	enforceNarrationCharacterLimit,
	formatCreativeDirectionForPrompt,
	formatManualStoryboardInstruction,
	formatProjectBibleInstruction,
	getNarrationCharacterTargetRange,
	normalizeCharacterId,
	normalizeCompactPromptField,
	normalizeCreativeDirectionPayload,
	normalizeMediaPrompt,
	normalizeSceneSignals,
	normalizeTransitionType,
	type ParsedCreativeDirection,
	resolveManualStoryboardPlan,
	tryParseJson,
} from "./helpers";
import {
	AUDIO_MODE_INSTRUCTION,
	buildCharacterInstruction,
	buildContinuityRule,
	buildCtaNarrationRule,
	buildNarrationRepairTemplate,
	buildNarrationStyleRules,
	buildNarrativeRoleInstruction,
	buildPromptContinuityPack,
	buildScene1HookRule,
	buildSceneContinuityContext,
	GLOBAL_NARRATION_RULES,
	getNarrativeRoleDurationGuidance,
	getPlanningBiasInstruction,
	INTENT_NARRATION_EXAMPLES,
	inferStoryPhase,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION,
	resolveScenePlan,
	TONE_INSTRUCTION,
	usesNarrativeArc,
} from "./index";
import {
	buildBriefAnalysisDirectionInstruction,
	isVlogBrief,
} from "./briefAnalysisGuidance";
import { generateSceneMediaPrompts } from "./mediaPromptWriter";
import {
	findHighRiskSceneBlueprints,
	findWeakSceneBlueprints,
	getWeakSceneReasons,
	hasUsableStructuredScene,
	type ParsedScene,
	type SceneBlueprint,
	type StoryPhase,
} from "./quality";
import { buildExpectedSceneSignalFieldsInstruction } from "./signalFields";
import { buildNarrationStyleGuide } from "./styleGuides";
import {
	normalizeSceneKeyword,
	normalizeSceneNarration,
	violatesTypeQuality,
} from "./validation";
import {
	buildViralQualityInstruction,
	buildViralStoryboardInstruction,
	describeViralWarning,
	getViralSceneQualityWarnings,
} from "./viralGrammar";

interface ParsedDecomposeResponse {
	scenes?: ParsedScene[];
}

export interface SceneWriterOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: number;
	targetDurationSeconds?: number;
	sceneBriefs?: StoryboardSceneBrief[];
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	lowQuality?: boolean;
	traceGroupId: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	creativePlan: ResolvedCreativeDirectionPlan | null;
}

export interface SceneWriterResult {
	sceneBlueprints: SceneBlueprint[];
	style: string;
	continuityPack: ReturnType<typeof buildPromptContinuityPack>;
	normalizedVisualStyle: ReturnType<typeof normalizeVideoVisualStyle>;
}

async function generateVisualConsistencyBible(
	blueprints: SceneBlueprint[],
	opts: {
		cast: ProjectCharacterProfile[];
		continuity: ProjectContinuityBible | null;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<string | null> {
	const castLines = opts.cast.length
		? opts.cast
				.map((c) => {
					const traits = [...c.physicalTraits, ...c.wardrobe]
						.filter(Boolean)
						.join(", ");
					return `${c.label}: ${traits}`;
				})
				.join("; ")
		: null;
	const sceneContext = blueprints
		.map(
			(s) =>
				`S${s.order}: ${s.locationAnchor ?? s.sceneKeyword} | ${s.ambience}`,
		)
		.join("\n");

	const raw = await generateJsonText({
		systemPrompt: `You are a cinematographer writing a shared visual bible for a short-form video.

Write 80-120 words in continuous prose (no bullet points, no headers) establishing the visual language ALL scenes must share:
- Color palette and grading (specific: "warm amber grain", not "warm tones")
- Lighting quality and consistency (golden hour? overcast? harsh industrial?)
- Material culture and period texture (surfaces, fabrics, objects present in this world)
- Environmental through-line (one visual element connecting all scenes)
${castLines ? `- Character appearance anchors: ${castLines}` : ""}

Do NOT describe plot or story beats — only what the camera sees. Be specific and concrete.

Return valid JSON only: { "bible": "..." }`,
		userPrompt: `Scenes:\n${sceneContext}${opts.continuity?.era ? `\nEra: ${opts.continuity.era}` : ""}${opts.continuity?.locationContext ? `\nLocation: ${opts.continuity.locationContext}` : ""}`,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "visual_bible",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.4,
		lowQuality: opts.lowQuality ?? false,
		onLog: opts.onLog,
	});

	const parsed = tryParseJson<{ bible?: string }>(raw);
	return parsed?.bible?.trim() || null;
}

async function rewriteHighRiskScenePrompts(
	scenes: SceneBlueprint[],
	opts: {
		consistencyBible?: string | null;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<Map<number, { imagePrompt: string; videoPrompt: string }>> {
	const systemPrompt = `You are a visual safety editor. Rewrite imagePrompt and videoPrompt for scenes flagged with a contentWarning signal.

REMOVE — these are the only things to remove:
- People being thrown, hurled, or projected by physical force
- People in violent motion: falling mid-impact, stumbling from a blast, reaching frantically while being struck
- Direct physical injury on people: wounds, impact on flesh, bodies in distress
- Phrases: "Camera shakes", "chaos erupts", "shockwave tears through", "violent motion", "cries out amid debris"

PRESERVE — these are visually important and must NOT be touched:
- Objects and everyday items in motion: table overturning, bowls flying, papers and debris scattering
- Architecture in collapse or distress: walls cracking, ceiling falling, beams visible — seen from a wide or mid shot without human bodies in the impact zone
- Atmospheric effects: white light surging, dust rolling, shockwave as a wall of pressure, debris floating in silence
- Characters as distant silhouettes, frozen in shock, or overwhelmed by light and atmosphere — not by physical impact

REPLACE people in violent motion with:
- Characters frozen mid-gesture, paralyzed by sudden blinding light, or held still by the scale of the force
- Distant silhouettes against the atmospheric event
- Camera that observes the environmental destruction without centering on human bodies

PRESERVE: location, time of day, color grading, emotional weight, character positions, shot size, all character visual identity (species name, costume, gear, and silhouette descriptions — these must survive the rewrite verbatim).
${opts.consistencyBible ? `\nVISUAL CONSISTENCY BIBLE — Rewritten prompts must honour this shared palette and lighting:\n${opts.consistencyBible}\n` : ""}
Return valid JSON only: { "scenes": [{ "order": number, "imagePrompt": string, "videoPrompt": string }] }`;

	const userPrompt = scenes
		.map((s) => {
			const risk = s.sceneSignals?.contentWarning ?? s.sceneSignals?.powerShift;
			return `Scene ${s.order} | risk: "${risk}" | characterIds: ${JSON.stringify(s.characterIds)}
imagePrompt: ${s.imagePrompt}
videoPrompt: ${s.videoPrompt}`;
		})
		.join("\n\n");

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "safety_rewrite",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.3,
		lowQuality: false,
		onLog: opts.onLog,
	});

	const parsed = tryParseJson<{
		scenes?: Array<{
			order?: number;
			imagePrompt?: string;
			videoPrompt?: string;
		}>;
	}>(raw);

	const result = new Map<
		number,
		{ imagePrompt: string; videoPrompt: string }
	>();
	for (const s of parsed?.scenes ?? []) {
		if (typeof s?.order === "number" && s.imagePrompt && s.videoPrompt) {
			result.set(s.order, {
				imagePrompt: s.imagePrompt,
				videoPrompt: s.videoPrompt,
			});
		}
	}
	return result;
}

async function rewriteVlogNarrationsAsSpeech(
	scenes: SceneBlueprint[],
	opts: {
		sourcePrompt: string;
		language: ProjectLanguage;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<Map<number, string>> {
	const languageLabel = opts.language === "en" ? "English" : "French";
	const systemPrompt = `You are a dialogue rewrite editor for creator vlog scenes.

Rewrite ONLY the narration field so it becomes the exact spoken line the visible creator says into the phone lens during that clip.

Rules:
- The creator speaks in ${languageLabel}, matching the project language.
- Keep the same scene event, location, chronology, and emotional beat.
- Do not write documentary captions, location cards, or third-person descriptions.
- Do not describe the creator from outside. The line must sound like the creator speaking live.
- Do not make the phone a visible prop. In a selfie vlog, the viewer is the phone lens.
- If the creator asks or reacts to another person, include only the creator's line here. Other characters' replies belong in videoPrompt, not narration.
- Other characters belong to their own world/era; do not make them speak modern ${languageLabel} unless the brief makes that plausible.
- Do not import props, slang, social behavior, or ideas from another context.
- Preserve named places, dates, and concrete reveals when useful, but make them conversational.
- Keep each line short enough to speak naturally in the scene duration.

Return strict JSON only:
{ "scenes": [{ "order": number, "narration": string }] }`;

	const userPrompt = `SOURCE BRIEF:
${opts.sourcePrompt}

SCENES:
${scenes
	.map(
		(scene) => `- Scene ${scene.order} (${scene.duration}s):
  currentNarration="${scene.narration}"
  storyboard="${scene.storyboardBrief ?? scene.goal}"
  subject="${scene.visualSubject ?? ""}"
  discovery="${scene.discoveryPoint ?? ""}"
  motion="${scene.motionBeat ?? ""}"
  location="${scene.locationAnchor ?? ""}"
  ending="${scene.endingFrame ?? ""}"`,
	)
	.join("\n")}`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "quality_retry",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.35,
		lowQuality: opts.lowQuality ?? false,
		onLog: opts.onLog,
	});
	const parsed = tryParseJson<{
		scenes?: Array<{ order?: number; narration?: string }>;
	}>(raw);
	const result = new Map<number, string>();
	for (const scene of parsed?.scenes ?? []) {
		if (typeof scene.order === "number" && scene.narration?.trim()) {
			result.set(scene.order, scene.narration.trim().replace(/\s+/g, " "));
		}
	}
	return result;
}

export async function generateSceneBlueprints(
	options: SceneWriterOptions,
): Promise<{ result?: SceneWriterResult; userError?: string }> {
	const {
		prompt,
		template,
		sceneCount,
		targetDurationSeconds,
		sceneBriefs,
		language,
		character,
		tone,
		visualStyle,
		audioMode,
		keepSourceAudioWhenAvailable = false,
		subtitleEnabled = true,
		ambienceTrackId,
		briefAnalysis = null,
		cast = [],
		continuity = null,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		lowQuality = false,
		traceGroupId,
		onTextGenerationLog,
		creativePlan,
	} = options;

	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const isVlog = isVlogBrief(briefAnalysis);
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const toneInstruction = TONE_INSTRUCTION[tone];
	const audioModeInstruction = AUDIO_MODE_INSTRUCTION[audioMode];
	const presetInstruction = PRESET_INSTRUCTION[normalizedVisualStyle];
	const manualStoryboardPlan = resolveManualStoryboardPlan(sceneBriefs);
	const plannedScenes =
		manualStoryboardPlan ??
		creativePlan?.plannedScenes ??
		resolveScenePlan(
			prompt,
			normalizedVisualStyle,
			targetDurationSeconds as never,
			sceneCount as never,
			{ isVlog },
		);
	const manualStoryboardInstruction =
		formatManualStoryboardInstruction(sceneBriefs);
	const projectBibleInstruction = formatProjectBibleInstruction({
		cast,
		continuity,
	});
	const style =
		creativePlan?.style ??
		[template, normalizedVisualStyle].filter(Boolean).join(", ");
	const continuityPack =
		creativePlan?.continuityPack ??
		buildPromptContinuityPack(prompt, normalizedVisualStyle);
	const characterInstruction =
		creativePlan?.characterInstruction ??
		buildCharacterInstruction(prompt, character, tone, normalizedVisualStyle, {
			isVlog,
		});
	const outputSettingsInstruction =
		creativePlan?.outputSettingsInstruction ??
		buildOutputSettingsInstruction({
			plannedScenes,
			targetDurationSeconds: targetDurationSeconds as never,
			audioMode,
			subtitleEnabled,
			keepSourceAudioWhenAvailable,
			ambienceTrackId,
		});
	const emotionalVisualInstruction =
		creativePlan?.emotionalVisualInstruction ??
		buildEmotionalVisualInstruction({
			audioMode,
			subtitleEnabled,
			tone,
		});
	const briefAnalysisInstruction =
		buildBriefAnalysisDirectionInstruction(briefAnalysis);

	const resolvedSceneCount = plannedScenes.length;
	const avgWordLen = language === "fr" ? 5.5 : 4.5;
	const narrationLengthInstruction = `NARRATION LENGTH — TARGET RANGE + HARD LIMIT (count characters including spaces before submitting):
${plannedScenes
	.map((scene) => {
		const range = getNarrationCharacterTargetRange(scene.duration, language);
		const approxWords = Math.round(range.ideal / avgWordLen);
		return `- Scene ${scene.order} (${scene.duration}s): target ${range.min}-${range.ideal} characters, hard max ${range.max} (~${approxWords} words)`;
	})
	.join("\n")}
Audio and subtitle settings do not change these targets: keep the narration text useful as planning metadata even when it is not rendered.
If your narration is below the minimum character count: you MUST write more — this is subtitle screen time, not a stylistic choice. Add a concrete sentence about what the viewer sees, feels, or hears in this moment. One-line captions are not acceptable for scenes longer than 3 seconds.
If your narration is over the hard max: cut sentences, not characters. Remove the least essential clause. Do not rephrase — shorten.`;
	const narrationDeliveryInstruction = subtitleEnabled
		? `NARRATION DELIVERY (subtitles enabled):
- Narration text will be displayed as on-screen subtitles for the full scene duration.
- The target character range is a READING TIME requirement, not a suggestion — a subtitle that is too short leaves the viewer staring at an empty screen.
- Do not write title cards or one-line captions. Each scene needs enough text to fill its screen time.
- BAD: "Le début de l'histoire." — BAD: "Paris, 2024." — BAD: "Chapitre 1." — these are title cards, not narration.
- GOOD: "Elle pose son sac sur la table. Il n'a pas encore remarqué. La pièce est silencieuse."
- Still make every scene understandable from the image and motion alone.`
		: `NARRATION DELIVERY:
- Subtitles are disabled, so narration text is internal planning metadata unless voice-over is enabled.
- Do not make the story depend on captions, title cards, readable signs, or on-screen writing.
- Put essential meaning into visible action, objects, expressions, composition, and camera movement.`;
	const streetInterviewSpeechInstruction =
		normalizedVisualStyle === "street_interview"
			? `STREET INTERVIEW SPEECH OVERRIDE:
- In this format, the JSON field named "narration" means: the interviewee's spoken words / subtitle transcript.
- Write it as the person speaking, not as a narrator describing the person.
- Use first person or direct address whenever possible.
- Forbidden third-person summary openings: "il raconte", "elle raconte", "il explique", "elle explique", "la personne dit", "l'homme confie", "la femme confie", "he says", "she says", "the person explains".
- The project language controls the speech language: if language=fr, write native French speech; if language=en, write native English speech.
- Write for spoken rhythm, not formal narration: short breath groups, natural pauses with the ellipsis character (…), and occasional native conversational markers only when they sound real.
- Avoid long comma chains and overpacked sentences because the generated voice may rush or swallow words.
- Keep the same speaker personality across scenes: same age, confidence, emotional restraint, and casual rhythm.`
			: "";
	const vlogSpeechInstruction =
		isVlog && normalizedVisualStyle !== "street_interview"
			? `VLOG SPEECH OVERRIDE:
- In this format, the JSON field named "narration" means: the on-camera creator's spoken words / subtitle transcript.
- Write exactly what the visible creator says to the audience in that clip. The line must be speakable while the action happens.
- Use first person, live reaction, and direct address whenever possible. The creator is not being described from outside; they are performing the vlog.
- Never write a location card, documentary caption, or third-person summary as narration. If the line sounds like a narrator describing the creator, rewrite it as the creator speaking naturally into the phone.
- The creator may be any gender or presentation implied by the source brief/cast. Do not default to a woman, man, or beauty profile unless the source brief/cast says so.
- GOOD spoken French: "Ok, je suis devant Notre-Dame… sauf qu'ils sont encore en train de la construire, et l'ouvrier vient de me crier dessus."
- GOOD spoken French with interaction: "Attendez, il me bloque avec sa hallebarde. Monsieur, je peux juste passer ?"
- Every narration must include either a live reaction, a decision, a direct audience aside, or an interaction attempt with someone/something nearby.
- Across the full scene list, avoid a sequence of pure face-camera monologues. Mix speech with physical action: fleeing/backing away, opening or blocking a door, grabbing an object, hiding, asking someone a question, reacting to an answer, or trying something that visibly fails.
- Do not make "I film / I show / I zoom / I put the phone down" the core action unless the phone itself causes the problem. The phone is the viewpoint; the scene action is the interruption, refusal, warning, object contact, blocked path, failed attempt, or decision happening during the vlog.
- If a locked storyboard beat only says someone watches or stares, upgrade the generated scene into plausible visible friction without changing the premise: a short refusal, warning gesture, hand reaching toward the phone, spear/door/body blocking the path, crowd shifting around the creator, or object pushed into their hands.
- Dialogue is welcome when the storyboard implies another person, voice, object, or obstacle can respond. Use short spoken exchanges or direct questions, but only where the interaction feels motivated.
- If another person answers the creator, keep the narration as the creator's line only; put the other person's answer in videoPrompt later as visible spoken dialogue.
- The creator speaks in the project language. Other people or creatures respond only in a language, sound, gesture, or nonverbal behavior plausible for their diegetic world. If a modern language would break the world, use gestures, confusion, refusal sounds, invented/local speech, or body language instead of modern dialogue.
- For scenes longer than 3s, give the creator enough spoken rhythm to fill the clip: two short breath groups usually work better than one caption.
- If the creator speaks in the videoPrompt, the spoken content must match this narration text exactly.`
			: "";
	const narrativeStructureInstruction = usesNarrativeArc(normalizedVisualStyle)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: "";
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArc(normalizedVisualStyle)
				? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms
- Serious tone does NOT mean minimal narration — still hit the character target range`
				: `If tone is serious or dramatic:
- No modern references unless the user's prompt explicitly asks for them
- Stay grounded in concrete sensory detail
- For atmospheric presets, prefer visual precision and emotional coherence over explanation
- Serious tone does NOT mean minimal narration — still hit the character target range`
			: "";
	const expectedSceneSignalFieldsInstruction =
		buildExpectedSceneSignalFieldsInstruction(normalizedVisualStyle);

	const directorScenePlan =
		creativePlan?.directorScenePlan ??
		plannedScenes.map((scene) => ({
			...scene,
			storyboardBrief: scene.goal,
			userBeat: "",
			visualBeat: "",
			reveal: "",
			forbidden: [],
		}));
	const creativeDirection =
		creativePlan?.creativeDirection ??
		({
			...normalizeCreativeDirectionPayload(undefined),
			scenes: directorScenePlan,
		} as Required<ParsedCreativeDirection>);
	const creativeDirectionPrompt =
		creativePlan?.creativeDirectionPrompt ??
		formatCreativeDirectionForPrompt(creativeDirection);
	const contrastBeatScenes = new Set<number>();
	let consecutiveEscalations = 0;
	for (let i = 0; i < directorScenePlan.length; i++) {
		const scene = directorScenePlan[i];
		if (!scene) continue;
		const phase = (scene as { storyPhase?: string }).storyPhase ?? "build";
		const isEscalation =
			scene.intent === "escalation" ||
			scene.intent === "escalate" ||
			(phase === "build" &&
				scene.intent !== "hook" &&
				scene.intent !== "setup");
		if (isEscalation) {
			consecutiveEscalations++;
			if (consecutiveEscalations >= 3) {
				const next = directorScenePlan[i + 1];
				if (next && (next as { storyPhase?: string }).storyPhase !== "climax") {
					contrastBeatScenes.add(next.order);
				}
			}
		} else {
			consecutiveEscalations = 0;
		}
	}
	const directorPlanInstructions = directorScenePlan
		.map((scene, idx) => {
			const isLastScene = idx === directorScenePlan.length - 1;
			const rawStoryPhase =
				(scene as { storyPhase?: string }).storyPhase ?? "build";
			// Force the last scene to cta for narrative-arc styles and creator/vlog formats:
			// the final beat should land the payoff while handing a specific question or
			// dilemma to the viewer, instead of ending as a closed summary.
			const storyPhase =
				isLastScene && (usesNarrativeArc(normalizedVisualStyle) || isVlog)
					? "cta"
					: rawStoryPhase;
			const contrastHint = contrastBeatScenes.has(scene.order)
				? "; CONTRAST BEAT — insert one brief pause, reaction shot, or static moment here before the next escalation to make the climax land harder"
				: "";
			return `- Scene ${scene.order}: ${scene.goal}; narrativeRole=${scene.narrativeRole || "none"}; storyPhase=${storyPhase}; locked user beat=${scene.userBeat || "none"}; visual beat=${scene.visualBeat || scene.goal}; reveal=${scene.reveal || scene.goal}; LOCKED duration ${scene.duration}s; duration guidance=${getNarrativeRoleDurationGuidance(scene.narrativeRole || scene.goal)}; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${scene.forbidden.join("; ") || "None"}${contrastHint}`;
		})
		.join("\n");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${audioModeInstruction}

${outputSettingsInstruction}

${emotionalVisualInstruction}

${briefAnalysisInstruction}

${manualStoryboardInstruction}

${projectBibleInstruction}

${presetInstruction}

${creativeDirectionPrompt}

CRITICAL CREATIVE PRIORITY:
- The creative direction bible and the user's original prompt beat category defaults.
- Do not replace the user's story with generic ${normalizedVisualStyle} tropes.
- Every scene should preserve at least one concrete user-specific detail when available.
- If the user asks for emotion, vulnerable people, abandonment, separation, or loss, preserve those details in the scene action and blocking, not only through atmosphere.
- The selected type should guide filming grammar, pacing, and mood only.
- Do not add a competing reveal, monster, object, location, or character that steals focus from the user's idea.
- Do not import elements from another context just to make a scene busier. Any added prop, reply, gesture, crowd behavior, or obstacle must be a direct implication of the source brief, locked storyboard, location, era, social situation, or continuity bible.

${characterInstruction}

TYPE-SPECIFIC DIRECTION:
- ${getPlanningBiasInstruction(normalizedVisualStyle)}
- Continuity focus: ${continuityPack.continuityFocus}
- Required elements: ${continuityPack.requiredElements.join("; ")}
- Forbidden elements: ${continuityPack.forbiddenElements.join("; ")}
${buildNarrativeRoleInstruction(normalizedVisualStyle)}

${buildViralStoryboardInstruction(normalizedVisualStyle)}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${directorPlanInstructions}
- Respect the locked duration for each scene. Do not change any duration.
- Do not change the story, order, reveal, or payoff from the locked plan
- Each scene's locked user beat must appear in that scene's narration or media prompts when it is not "none"
- The final scene must resolve the locked final reveal from the director plan AND turn it into a specific social question, dilemma, contradiction, or open loop. Do not end on a closed summary.
- Early scenes should hook fast, middle scenes should explain or escalate, final scene should land clearly
- Treat intent, energy, and ambience as mandatory directing constraints, not optional inspiration
- Keep the same world logic across scenes while letting the intensity progress

---

STEP 2 — NARRATION:
${narrationLengthInstruction}
${narrationDeliveryInstruction}
${streetInterviewSpeechInstruction}
${vlogSpeechInstruction}
${INTENT_NARRATION_EXAMPLES}
${NARRATION_FEW_SHOT}

${GLOBAL_NARRATION_RULES}

${buildContinuityRule(normalizedVisualStyle)}

${buildScene1HookRule(normalizedVisualStyle)}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable
- Make the first line of scene 1 feel immediately scroll-stopping
- Do not write narration as a plain visual caption. The narration must add meaning, stakes, irony, explanation, or a reframe that the image alone does not already provide.
- Prefer direct statements over intro phrases or throat-clearing
- OPEN LOOP — For build and escalation scenes, end the narration on something unresolved: an action mid-way, a consequence still arriving, a tension not yet broken. Do NOT summarize what just happened — make the viewer feel the next scene is inevitable. BAD: "Le gorille a esquivé." ← closes the loop. GOOD: "Le gorille recule. Pas assez." ← the next scene is already implied. EXCEPTION for ABSURD style: escalation scenes must close the loop with the deadpan result — the joke requires stating the flat failure immediately. BAD (absurd escalation): "Il fonce. L'adversaire attend." GOOD (absurd escalation): "Il fonce. Résultat : le sol."
- Avoid generic openings like "Voici", "Imagine", "Dans cette scène", "On voit"
- NARRATION FROM BEAT — the narration must reference the specific named object, place, or action from the locked user beat for that scene. If the user beat mentions a photograph with a child's face, the narration must name it — not write "l'humidité imprègne la combinaison". Thin atmospheric captions are forbidden when the user beat contains a concrete named detail. BAD user beat: "Je touche l'or" → thin narration acceptable. GOOD user beat: "Je retourne le lingot — REICHSBANK · 1944 · 12,5 KG gravé sur la face" → narration MUST name the engraving, the weight, or the year.
- REVEAL/PAYOFF NARRATION — for scenes with intent=reveal, intent=payoff, or storyPhase=payoff: physical transition descriptions ("l'eau se calme", "le courant retombe", "la pression diminue") are NOT narration — they are at most a subordinate clause. The FIRST main clause must name what IS there. The viewer can see the transition happen — they need the narration to tell them what they are SEEING. BAD: "Le courant faiblit, la pression retombe sur mes épaules." for a gold discovery scene — the gold is not mentioned. GOOD: "Des lingots. Des dizaines. Alignés dans des caisses ouvertes, intacts depuis 1944." GOOD: "Il y en a partout. De l'or. Des caisses du sol au plafond." BAD: "Le lingot pèse lourd dans ma main, la surface glacée glisse sous mes doigts." for a scene where the REICHSBANK engraving is the payoff. GOOD: "REICHSBANK. 1944. Douze kilos cinq. La croix gammée gravée dans l'or."
- If the topic is historical or factual, anchor scenes with named actors, places, dates, institutions, or concrete mechanisms whenever possible
- If the tone is humor, keep the joke compact and built on a real contrast, not random chaos

${narrativeStructureInstruction}

${usesNarrativeArc(normalizedVisualStyle) || isVlog ? buildCtaNarrationRule(normalizedVisualStyle, { isVlog }) : ""}

${toneSpecificNarrationRules}
${buildNarrationStyleGuide(normalizedVisualStyle, tone)}
${buildNarrationStyleRules(normalizedVisualStyle)}
${buildViralQualityInstruction(normalizedVisualStyle)}

---

STEP 3 — SCENE KEYWORD:
- Write 1 compact visual keyword string in English
- 4 to 12 words maximum
- This is NOT a full image prompt and NOT a sentence
- Use comma-separated concrete visual elements only
- Focus on the strongest scene anchor: place, subject, decay/material/detail, or discovery
- Make the scene intent, energy, and ambience obvious through concrete nouns
- Never copy instructions, templates, or meta prompt language
- No camera directions
- No full action sentence
- No style string
- No quotation marks

STEP 4 — STRUCTURED VISUAL FIELDS:
POV CONSTRAINT — when the scene contains a POV character (renderIdentity[0] starts with "POV"): visualSubject, startingFrame, endingFrame, motionBeat must describe what the character's eyes see (hands, environment, torch beam, rock surface, water) — NEVER the mask, face, diving mask, helmet, goggles, visor, or any gear worn on the head. These are behind the lens. If the storyboard brief mentions them, translate to the observable equivalent: "fog on mask" → "slight mist in the water ahead", "torch on helmet" → "torch beam sweeping from the viewer's position", "breathing regulator" → "bubbles rising from below the frame edge".
- visualSubject: 3 to 10 words, English, the dominant thing the viewer sees at T=0 — post-arrival, same constraint as startingFrame. BAD: "emerging into grand stone chamber, statues looming" — GOOD: "colossal statues looming in vast stone chamber"
- discoveryPoint: 3 to 12 words, English, the specific clue / reveal / anomaly that makes this scene worth watching
- motionBeat: 4 to 12 words, English, one filmable move that begins FROM startingFrame — describes what changes inside the clip, never how the character arrived at startingFrame
- locationAnchor: 3 to 12 words, English, the exact place or sub-space keeping scene continuity grounded
- transitionType: choose exactly one of: enter, approach, observe, discover, escalate, reveal, payoff
- shotIntent: 5 to 14 words, English, what the shot is trying to communicate dramatically
- startingFrame: 4 to 12 words, English, the ALREADY-ARRIVED state — what the viewer sees at T=0, after any transition from the previous scene has already completed. For transitionType=enter/reveal/discover: the character is already inside the new location. BAD: "hand approaching cave mouth" — GOOD: "gloved hand just inside cave mouth, torch active". BAD: "emerging into the vast chamber" — GOOD: "inside stone chamber, statue silhouettes visible in torchlight"
- turningPoint: 4 to 14 words, English, the change or interruption that happens inside this clip
- endingFrame: 4 to 12 words, English, the LAST VISIBLE STATE of this clip — what the viewer sees at the final frame, positioned so the next scene's startingFrame connects naturally from it. Not an emotion label — a spatial/visual description.
- cameraFeel: 3 to 8 words, English, generic camera energy only
- dramaticFocus: 3 to 8 words, English, the human or dramatic tension to hold onto
- Keep the core five fields compact and concrete
- Keep these six cinematic fields compact and concrete
- No full sentences, no meta instructions, no style prose
- Do not invent props, gestures, or mini-events that are not present in the user's prompt, storyboard brief, or obvious immediate implication of the beat
- Use these fields to express scene grammar, not to create new story content
${isVlog ? "- VLOG STRUCTURED FIELDS: turn the locked storyboard interaction into physical clip mechanics. motionBeat, turningPoint, and endingFrame should show what the creator does or what responds to them: hand on object, step back, failed opening, blocked path, off-camera answer, chase/escape movement, or direct reaction. Avoid static fields where the creator only 'shows' or 'looks at' something." : ""}

CLIP BOUNDARY MODEL — each clip runs from startingFrame → turningPoint → endingFrame:
- startingFrame is T=0 of THIS clip. The transition/arrival from the previous scene is already complete. Approach and entry belong to the PREVIOUS clip's endingFrame and last action.
- endingFrame is the last visible state of THIS clip. The NEXT clip's startingFrame must follow naturally from it — write endingFrame as a visual handoff position, not a tone tag.
BAD (scene entering water): startingFrame="hand about to pierce water surface", motionBeat="hand plunges, bubbles erupt, light fractures" — arrival is the motionBeat, but the imagePrompt will already be post-entry; this contradicts T=0
GOOD (scene already underwater): startingFrame="gloved hand below surface, bubbles rising, deep blue below", motionBeat="hand extends deeper, school of fish scatters past lens, light fades"
BAD (scene entering chamber): startingFrame="emerging slowly through crack into vast chamber", motionBeat="slow emergence, statues revealed from darkness"
GOOD (scene inside chamber): startingFrame="inside stone chamber, torch beam cutting darkness, statue silhouette ahead", motionBeat="torch sweeps left, colossal carved face fills the beam, dust drifts"
Exception — historical, documentary, science styles: when a camera move IS the scene content (a measured pan toward ruins, a deliberate push in on a mechanism), the approach is valid in startingFrame and motionBeat. The post-arrival rule applies to spatial location transitions (entering a building, going underwater), not to camera movements within an already-established location.
${expectedSceneSignalFieldsInstruction}

CHARACTER PRESENCE:
- Character presence is a narrative choice — not every scene requires characters.
- For each scene, output a characterIds array containing only the IDs of characters actually visible in that scene.
- Use characterIds: [] for atmospheric shots, wide establishing exteriors, environmental close-ups, or any scene where no specific character needs to be present.
- Only include a character ID if that character is an active or visible element in the imagePrompt.
- Available character IDs come from the cast provided in the project bible. If no cast exists, always use [].
- Character IDs must be ASCII-only: lowercase letters a–z, digits 0–9, hyphens. No accented or special characters. BAD: "tricératops", "vélociraptor-livreur". GOOD: "triceratops", "velociraptor-livreur".

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, sceneKeyword, visualSubject, discoveryPoint, motionBeat, locationAnchor, transitionType, shotIntent, startingFrame, turningPoint, endingFrame, cameraFeel, dramaticFocus, sceneSignals, duration, characterIds
- Do NOT include imagePrompt or videoPrompt — these are generated in a separate pass
- Avoid repeating the same wording across scenes

Return JSON with ${resolvedSceneCount} scenes.`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		temperature: 0.7,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	if (!raw) return { userError: "No response" };

	let parsed = tryParseJson<ParsedDecomposeResponse>(raw);
	if (!parsed) {
		const retryRaw = await generateJsonText({
			systemPrompt,
			userPrompt: `Prompt: ${prompt}

Return strictly valid JSON. Do not add markdown fences, commentary, or any text before or after the JSON object.`,
			provider,
			traceGroupId,
			requestKind: "json_retry",
			openaiApiKey,
			falApiKey,
			temperature: 0.3,
			lowQuality,
			onLog: onTextGenerationLog,
		});
		parsed = tryParseJson<ParsedDecomposeResponse>(retryRaw);
	}

	if (!parsed) {
		return {
			userError:
				"The scene decomposition model returned invalid JSON after retry.",
		};
	}

	if ((parsed.scenes?.length ?? 0) !== resolvedSceneCount) {
		return {
			userError: `The scene decomposition returned ${parsed.scenes?.length ?? 0} scenes, expected ${resolvedSceneCount}.`,
		};
	}

	const buildSceneBlueprints = (
		response: ParsedDecomposeResponse,
	): SceneBlueprint[] =>
		directorScenePlan.map((plannedScene, index) => {
			const s = response.scenes?.[index];
			const sceneContinuityContext = buildSceneContinuityContext(
				plannedScenes,
				index,
				normalizedVisualStyle,
			);
			const order = typeof s?.order === "number" ? s.order : plannedScene.order;
			const duration: SceneDurationOption = plannedScene.duration;
			const isLastScene = index === directorScenePlan.length - 1;
			const useFallbackForQuality =
				violatesTypeQuality(normalizedVisualStyle, s) ||
				!hasUsableStructuredScene(s);
			const parsedNarration = normalizeSceneNarration(s?.narration) ?? "";
			const narration = enforceNarrationCharacterLimit({
				narration: parsedNarration,
				duration,
				language,
			});
			const selectedSceneKeyword =
				normalizeSceneKeyword(s?.sceneKeyword) ??
				normalizeSceneKeyword(s?.imagePrompt) ??
				normalizeCompactPromptField(plannedScene.goal);
			const briefCharacterIds = sceneBriefs?.[index]?.characterIds;
			const llmCharacterIds = s?.characterIds;
			const hasExplicitCharacterIds =
				(briefCharacterIds?.length ?? 0) > 0 || llmCharacterIds !== undefined;
			return {
				id: `scene-${traceGroupId}-${index + 1}`,
				order,
				storyboardSceneId: sceneBriefs?.[index]?.id ?? null,
				hasExplicitCharacterIds,
				characterIds: briefCharacterIds?.length
					? briefCharacterIds
					: llmCharacterIds !== undefined
						? (llmCharacterIds ?? []).map(normalizeCharacterId).filter(Boolean)
						: [],
				narration,
				sceneKeyword: selectedSceneKeyword ?? plannedScene.goal,
				visualSubject: normalizeCompactPromptField(
					s?.visualSubject,
					selectedSceneKeyword,
				),
				discoveryPoint: normalizeCompactPromptField(
					s?.discoveryPoint,
					plannedScene.goal,
				),
				motionBeat: normalizeCompactPromptField(
					s?.motionBeat,
					plannedScene.intent,
				),
				locationAnchor: normalizeCompactPromptField(
					s?.locationAnchor,
					selectedSceneKeyword,
				),
				transitionType: normalizeTransitionType(
					s?.transitionType,
					plannedScene.intent,
				),
				sceneSignals: {
					...(normalizeSceneSignals(s?.sceneSignals) ?? {}),
					...(plannedScene.narrativeRole
						? {
								narrativeRole: plannedScene.narrativeRole,
								creatorArcRole: plannedScene.narrativeRole,
							}
						: {}),
				},
				goal: plannedScene.goal,
				intent: plannedScene.intent,
				storyPhase: (() => {
					const raw =
						(plannedScene as { storyPhase?: StoryPhase }).storyPhase ??
						inferStoryPhase(
							plannedScene.intent,
							plannedScene.narrativeRole,
							plannedScene.order,
							directorScenePlan.length,
						);
					return isLastScene &&
						(usesNarrativeArc(normalizedVisualStyle) || isVlog)
						? "cta"
						: raw;
				})(),
				energy: plannedScene.energy,
				ambience: plannedScene.ambience,
				shotIntent: normalizeCompactPromptField(
					s?.shotIntent,
					plannedScene.goal,
				),
				startingFrame: normalizeCompactPromptField(
					s?.startingFrame,
					s?.visualSubject ?? selectedSceneKeyword,
				),
				turningPoint: normalizeCompactPromptField(
					s?.turningPoint,
					s?.discoveryPoint ?? plannedScene.goal,
				),
				endingFrame: normalizeCompactPromptField(
					s?.endingFrame,
					s?.discoveryPoint ?? plannedScene.goal,
				),
				cameraFeel: normalizeCompactPromptField(
					s?.cameraFeel,
					s?.motionBeat ?? plannedScene.intent,
				),
				dramaticFocus: normalizeCompactPromptField(
					s?.dramaticFocus,
					plannedScene.energy,
				),
				imagePrompt: normalizeMediaPrompt(s?.imagePrompt),
				videoPrompt: normalizeMediaPrompt(s?.videoPrompt),
				forbidden: directorScenePlan[index]?.forbidden ?? [],
				storyboardBrief: directorScenePlan[index]?.storyboardBrief || undefined,
				duration,
				sceneContinuityContext,
				useFallbackForQuality,
			};
		});

	let sceneBlueprints = buildSceneBlueprints(parsed);
	let weakSceneBlueprints = findWeakSceneBlueprints(
		sceneBlueprints,
		language,
		normalizedVisualStyle,
	);

	for (
		let repairAttempt = 1;
		repairAttempt <= 3 && weakSceneBlueprints.length;
		repairAttempt += 1
	) {
		const weakOrders = new Set(weakSceneBlueprints.map((s) => s.order));
		const qualityRetryRaw = await generateJsonText({
			systemPrompt,
			userPrompt: `Prompt: ${prompt}

The previous decomposition had weak scenes. Repair ONLY the scenes listed below.
Keep the same story, chronology, and durations. Do not invent a new story.
Repair attempt ${repairAttempt}/3. If a scene is listed again, the previous repair was still rejected.

Full scene plan for context:
${directorScenePlan.map((s) => `- Scene ${s.order}: ${s.storyboardBrief}`).join("\n")}

Scenes to repair (return ONLY these in your response):
${weakSceneBlueprints
	.map((scene) => {
		const index = Math.max(0, scene.order - 1);
		const brief =
			sceneBriefs?.[index]?.brief ?? directorScenePlan[index]?.storyboardBrief;
		const reasons = getWeakSceneReasons({
			scene,
			language,
			visualStyle: normalizedVisualStyle,
			sceneIndex: index,
			sceneCount: sceneBlueprints.length,
		}).join("; ");
		const range = getNarrationCharacterTargetRange(scene.duration, language);
		const currentLen = scene.narration?.length ?? 0;
		const isThinNarration = currentLen < range.min;
		const avgWordLen = language === "fr" ? 5.5 : 4.5;
		const minWords = Math.round(range.min / avgWordLen);
		const repairTemplate = buildNarrationRepairTemplate(normalizedVisualStyle);
		const narrationNote = isThinNarration
			? `
  ⚠ NARRATION TOO SHORT — ${currentLen} chars written, need ${range.min}–${range.ideal} chars (≈${minWords}+ words).
  Current (rejected): "${scene.narration}"
  Required fix: write at least ${minWords} words using this structure:
  ${repairTemplate}
  Do NOT add padding words — add new concrete information about what the viewer sees, hears, or registers in this exact beat.
  Every sentence must add information. Forbidden: repeating the same information in different words.`
			: "";
		return `- Scene ${scene.order}: ${brief}
  Current narration: "${scene.narration}"
  Current visualSubject: ${scene.visualSubject ?? "missing"}
  Current discoveryPoint: ${scene.discoveryPoint ?? "missing"}
  Current motionBeat: ${scene.motionBeat ?? "missing"}
  Issues: ${reasons}${narrationNote}`;
	})
	.join("\n")}

Return JSON with ONLY the repaired scenes: { "scenes": [...] }
Each scene must include all fields: order, narration, sceneKeyword, visualSubject, discoveryPoint, motionBeat, locationAnchor, transitionType, shotIntent, startingFrame, turningPoint, endingFrame, cameraFeel, dramaticFocus, sceneSignals, duration, characterIds. Do NOT include imagePrompt or videoPrompt.
For humor/absurd scenes, every attempt scene must include a visible failed result in narration or discoveryPoint: no effect, ignored, fails, stuck, collapses, champion unmoved, or equivalent in the project language.
Return strictly valid JSON only.`,
			provider,
			traceGroupId,
			requestKind: "quality_retry",
			openaiApiKey,
			falApiKey,
			anthropicApiKey,
			temperature: 0.4,
			lowQuality,
			onLog: onTextGenerationLog,
		});
		const qualityRetryParsed =
			tryParseJson<ParsedDecomposeResponse>(qualityRetryRaw);
		if (qualityRetryParsed?.scenes?.length) {
			const repairedByOrder = new Map<number, ParsedScene>(
				qualityRetryParsed.scenes
					.filter(
						(s): s is ParsedScene & { order: number } =>
							typeof s?.order === "number" && weakOrders.has(s.order),
					)
					.map((s) => [s.order, s]),
			);
			if (repairedByOrder.size > 0) {
				const mergedParsed: ParsedDecomposeResponse = {
					scenes: (parsed.scenes ?? []).map((s) => {
						if (typeof s?.order !== "number" || !repairedByOrder.has(s.order))
							return s;
						const repaired = repairedByOrder.get(s.order) ?? s;
						return {
							...repaired,
							// preserve original characterIds if repair didn't output them
							characterIds: repaired.characterIds ?? s.characterIds,
						};
					}),
				};
				sceneBlueprints = buildSceneBlueprints(mergedParsed);
				weakSceneBlueprints = findWeakSceneBlueprints(
					sceneBlueprints,
					language,
					normalizedVisualStyle,
				);
			}
		}
	}

	sceneBlueprints = sceneBlueprints.map((scene, index) => {
		const viralWarnings = getViralSceneQualityWarnings({
			scene,
			index,
			sceneCount: sceneBlueprints.length,
			visualStyle: normalizedVisualStyle,
			language,
		});
		if (!viralWarnings.length) return scene;
		return {
			...scene,
			sceneSignals: {
				...(scene.sceneSignals ?? {}),
				viralQualityWarnings: viralWarnings
					.map(describeViralWarning)
					.join("; "),
			},
		};
	});

	// Only structural issues (missing fields, useFallbackForQuality) cause a hard fail.
	// Thin narration passes through — it's flagged as a warning so users can fix it.
	const structurallyBrokenScene = weakSceneBlueprints.find(
		(s) => s.useFallbackForQuality,
	);
	if (structurallyBrokenScene) {
		return {
			userError: `Scene ${structurallyBrokenScene.order} from decomposition was too weak or incomplete after retry.`,
		};
	}

	if (isVlog && sceneBlueprints.length) {
		const rewrittenNarrations = await rewriteVlogNarrationsAsSpeech(
			sceneBlueprints,
			{
				sourcePrompt: prompt,
				language,
				provider,
				traceGroupId,
				openaiApiKey,
				falApiKey,
				anthropicApiKey,
				lowQuality,
				onLog: onTextGenerationLog,
			},
		);
		if (rewrittenNarrations.size > 0) {
			sceneBlueprints = sceneBlueprints.map((scene) => ({
				...scene,
				narration: rewrittenNarrations.get(scene.order) ?? scene.narration,
			}));
		}
	}

	// Phase 1.5 — visual consistency bible (shared palette + lighting thread for Phase 2).
	// Skipped for styles where each scene is intentionally a standalone visual beat and a shared
	// palette would homogenize what must stay disconnected (absurd) or over-constrain the
	// energy of the mashup collision (mashup).
	const SKIP_CONSISTENCY_BIBLE = new Set(["absurd", "mashup"]);
	const consistencyBible = SKIP_CONSISTENCY_BIBLE.has(normalizedVisualStyle)
		? null
		: await generateVisualConsistencyBible(sceneBlueprints, {
				cast,
				continuity,
				provider,
				traceGroupId,
				openaiApiKey,
				falApiKey,
				anthropicApiKey,
				lowQuality,
				onLog: onTextGenerationLog,
			});

	// Phase 2 — generate media prompts from the finalised structure.
	// The model now has a focused task (visual only) and full cast + continuity context.
	const mediaResults = await generateSceneMediaPrompts({
		sceneBlueprints,
		sourcePrompt: prompt,
		visualStyle,
		template,
		language,
		cast,
		continuity,
		briefAnalysis,
		consistencyBible,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		lowQuality,
		traceGroupId,
		onLog: onTextGenerationLog,
	});

	if (mediaResults) {
		sceneBlueprints = sceneBlueprints.map((scene) => {
			const media = mediaResults.get(scene.order);
			if (!media) return scene;
			const rawVideo = normalizeMediaPrompt(media.videoPrompt);
			return {
				...scene,
				imagePrompt:
					normalizeMediaPrompt(media.imagePrompt) ?? scene.imagePrompt,
				imagePromptReady:
					normalizeMediaPrompt(media.imagePrompt) != null
						? true
						: scene.imagePromptReady,
				// Clause clamp is applied pre-resolve inside generateSceneMediaPrompts —
				// do not re-clamp here or the post-resolution comma count (inflated by
				// CHARACTER[id] expansions) will truncate real action beats.
				videoPrompt: rawVideo ?? scene.videoPrompt,
				characterIds: scene.characterIds?.length
					? scene.characterIds
					: media.characterIds !== undefined
						? media.characterIds
						: scene.characterIds,
			};
		});
	}

	// Safety rewrite pass — runs after phase 2 so prompts are populated
	const highRiskScenes = findHighRiskSceneBlueprints(sceneBlueprints);
	if (highRiskScenes.length) {
		const safeRewrites = await rewriteHighRiskScenePrompts(highRiskScenes, {
			consistencyBible,
			provider,
			traceGroupId,
			openaiApiKey,
			falApiKey,
			anthropicApiKey,
			lowQuality,
			onLog: onTextGenerationLog,
		});
		if (safeRewrites.size > 0) {
			sceneBlueprints = sceneBlueprints.map((scene) => {
				const rewrite = safeRewrites.get(scene.order);
				if (!rewrite) return scene;
				const newImagePrompt =
					normalizeMediaPrompt(rewrite.imagePrompt) ?? scene.imagePrompt;
				const newVideoPrompt = normalizeMediaPrompt(rewrite.videoPrompt);
				return {
					...scene,
					imagePrompt: newImagePrompt,
					videoPrompt: newVideoPrompt ?? scene.videoPrompt,
				};
			});
		}
	}

	return {
		result: {
			sceneBlueprints,
			style,
			continuityPack,
			normalizedVisualStyle,
		},
	};
}
