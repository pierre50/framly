import { randomUUID } from "node:crypto";
import {
	type DecomposedScene,
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type SceneCountOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoAudioMode,
	type VideoCharacter,
	type ProjectLanguage,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import { deriveSceneSignals } from "../../services/project/deriveSceneSignals";
import {
	buildImagePromptFromScene,
	buildVideoPromptFromScene,
	finalizeScenePromptPackages,
} from "../../services/project/scenePrompts";
import {
	buildFakeDecomposition as buildFakeDecompositionFromFallbacks,
	buildFallbackSceneContent as buildFallbackSceneContentFromFallbacks,
} from "./decomposeFallbacks";
import type { PlannedScene } from "./decomposeRules";
import {
	buildCharacterInstruction as buildCharacterInstructionFromRules,
	buildPromptContinuityPack as buildPromptContinuityPackFromRules,
	buildSceneContinuityContext,
	getPlanningBiasInstruction as getPlanningBiasInstructionFromRules,
	AUDIO_MODE_INSTRUCTION as RULE_AUDIO_MODE_INSTRUCTION,
	GLOBAL_NARRATION_RULES as RULE_GLOBAL_NARRATION_RULES,
	LANGUAGE_INSTRUCTION as RULE_LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT as RULE_NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION as RULE_PRESET_INSTRUCTION,
	SCENE_CONTINUITY_RULES as RULE_SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION as RULE_TONE_INSTRUCTION,
	resolveScenePlan as resolveScenePlanFromRules,
	usesNarrativeArc as usesNarrativeArcFromRules,
} from "./decomposeRules";
import { buildExpectedSceneSignalFieldsInstruction } from "./decomposeSignalFields";
import { tryParseJson } from "./aiJson";
import {
	buildEmotionalVisualInstruction,
	buildOutputSettingsInstruction,
	buildStoryboardLanguageInstruction,
	enforceNarrationCharacterLimit,
	formatCreativeDirectionForPrompt,
	formatManualStoryboardInstruction,
	formatProjectBibleInstruction,
	getNarrationCharacterTargetRange,
	normalizeCompactPromptField,
	normalizeCreativeDirectionPayload,
	normalizeDirectorScenePlan,
	normalizeMediaPrompt,
	normalizeSceneSignals,
	normalizeTransitionType,
	resolveManualStoryboardPlan,
	type ParsedCreativeDirection,
} from "./decomposePromptHelpers";
import {
	normalizeSceneKeyword as normalizeSceneKeywordFromValidation,
	normalizeSceneNarration as normalizeSceneNarrationFromValidation,
	violatesTypeQuality as violatesTypeQualityFromValidation,
} from "./decomposeValidation";
import { isFakeMode } from "./fakeMode";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "./textGeneration";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

export type TextGenerationProvider = "fal" | "openai";

interface ParsedScene {
	order?: number;
	narration?: string;
	sceneKeyword?: string;
	visualSubject?: string;
	discoveryPoint?: string;
	motionBeat?: string;
	locationAnchor?: string;
	transitionType?: string;
	sceneSignals?: Record<string, string | null>;
	imagePrompt?: string;
	videoPrompt?: string;
	duration?: number;
}

interface ParsedDecomposeResponse {
	scenes?: ParsedScene[];
}

interface DecomposePromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	sceneBriefs?: StoryboardSceneBrief[];
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

interface StoryboardPromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

async function resolveCreativeDirectionPlan(params: StoryboardPromptOptions) {
	const {
		prompt,
		template,
		sceneCount,
		targetDurationSeconds,
		language,
		character,
		tone,
		visualStyle,
		audioMode,
		keepSourceAudioWhenAvailable = false,
		subtitleEnabled = true,
		ambienceTrackId,
		provider,
		openaiApiKey,
		falApiKey,
		lowQuality = false,
		traceGroupId = randomUUID(),
		onTextGenerationLog,
	} = params;
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const style = [
		VIDEO_TEMPLATE_STYLES[template],
		VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
	]
		.filter(Boolean)
		.join(", ");
	const continuityPack = buildPromptContinuityPackFromRules(
		prompt,
		normalizedVisualStyle,
	);
	const plannedScenes = resolveScenePlanFromRules(
		prompt,
		normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
	);
	const outputSettingsInstruction = buildOutputSettingsInstruction({
		plannedScenes,
		targetDurationSeconds,
		audioMode,
		subtitleEnabled,
		keepSourceAudioWhenAvailable,
		ambienceTrackId,
	});
	const emotionalVisualInstruction = buildEmotionalVisualInstruction({
		audioMode,
		subtitleEnabled,
		tone,
	});
	const storyboardLanguageInstruction =
		buildStoryboardLanguageInstruction(language);
	const resolvedSceneCount = plannedScenes.length;

	const creativeDirectionSystemPrompt = `You are a sharp TikTok creative director.

Your job is to create the locked film plan.
Do NOT write narration, image prompts, or video prompts.
Do NOT let the selected type replace the user's story.

Selected type: ${normalizedVisualStyle}
Style hint: ${style}
Scene count: ${resolvedSceneCount}
${outputSettingsInstruction}
${emotionalVisualInstruction}
${storyboardLanguageInstruction}
Target scene durations and rough roles:
${plannedScenes
	.map(
		(scene) =>
			`- Scene ${scene.order}: ${scene.duration}s, intent=${scene.intent}, baseline role=${scene.goal}`,
	)
	.join("\n")}

Rules:
- The user's prompt has priority over all style defaults.
- Use the selected type only as filming grammar.
- Do not invent a different final reveal.
- Do not add category tropes unless the user asked for them.
- Extract concrete must-preserve details: place, object, character, mood, reveal, transformation, and specific sequence.
- Build exactly ${resolvedSceneCount} scene briefs.
- Each scene brief must preserve one concrete beat from the user's prompt when possible.
- Each scene brief should read like a filmable beat, not a vague summary.
- When the user's prompt contains people, relationships, blocking, or emotion, mention who is there, what visibly happens, and what changes in that moment.
- Prefer "father and son step outside and see Vesuvius erupt behind fleeing neighbors" over "they discover the eruption".
- Prefer "the grandmother cannot keep up, the family must say goodbye in the burning street" over "emotional farewell".
- If the user clearly mentions vulnerable people, family separation, abandonment, fear, or loss, preserve those human stakes as written. Do not reduce a people-focused brief to only empty streets or props.
- The final scene must land the user's real payoff, not a generic category payoff.
- Keep everything concise and useful for the next prompter call.

Return valid JSON only with:
{
  "coreIdea": string,
  "visualIdentity": string,
  "mustPreserve": string[],
  "mainReveal": string,
  "progression": string[],
  "doNotAdd": string[],
  "typeUse": string,
  "tiktokHook": string,
  "videoTitle": string (short TikTok-style video title, max 6 words, punchy and specific to the user's content — NOT a generic category label),
  "scenes": [
    {
      "order": number,
      "duration": 5 | 7 | 10,
      "storyboardBrief": string,
      "goal": string,
      "intent": "hook" | "setup" | "development" | "escalation" | "reveal" | "climax" | "payoff",
      "energy": string,
      "ambience": string,
      "userBeat": string,
      "visualBeat": string,
      "reveal": string,
      "forbidden": string[]
    }
  ]
}`;

	const creativeDirectionRaw = await generateJsonText({
		systemPrompt: creativeDirectionSystemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		temperature: 0.6,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	const parsedCreativeDirection =
		tryParseJson<ParsedCreativeDirection>(creativeDirectionRaw);
	const directorScenePlan = normalizeDirectorScenePlan(
		parsedCreativeDirection,
		plannedScenes,
	);
	const creativeDirection = {
		...normalizeCreativeDirectionPayload(parsedCreativeDirection),
		scenes: directorScenePlan,
	};

	return {
		traceGroupId,
		style,
		continuityPack,
		plannedScenes,
		directorScenePlan,
		creativeDirection,
		creativeDirectionPrompt:
			formatCreativeDirectionForPrompt(creativeDirection),
		outputSettingsInstruction,
		emotionalVisualInstruction,
		normalizedVisualStyle,
		characterInstruction: buildCharacterInstructionFromRules(
			prompt,
			character,
			tone,
		),
	};
}

export async function generateStoryboardPrompt(
	params: StoryboardPromptOptions,
): Promise<{
	scenes: StoryboardSceneBrief[];
	traceGroupId: string;
	videoTitle: string | null;
}> {
	const plan = await resolveCreativeDirectionPlan(params);
	return {
		traceGroupId: plan.traceGroupId,
		videoTitle: plan.creativeDirection.videoTitle || null,
		scenes: plan.directorScenePlan.map((scene) => ({
			id: randomUUID(),
			order: scene.order,
			duration: scene.duration,
			brief: scene.storyboardBrief,
			userBeat: scene.userBeat || undefined,
			visualBeat: scene.visualBeat || undefined,
			reveal: scene.reveal || undefined,
			mustPreserve: [
				scene.userBeat,
				scene.visualBeat,
				scene.reveal,
				...plan.creativeDirection.mustPreserve,
			]
				.map((item) => item?.trim().replace(/\s+/g, " "))
				.filter((item): item is string => Boolean(item))
				.filter((item, index, array) => array.indexOf(item) === index)
				.slice(0, 8),
			forbidden: scene.forbidden.length ? scene.forbidden : undefined,
		})),
	};
}

export async function decomposePrompt({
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
	cast = [],
	continuity = null,
	provider,
	openaiApiKey,
	falApiKey,
	fakeData,
	lowQuality = false,
	traceGroupId = randomUUID(),
	onTextGenerationLog,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const langInstruction = RULE_LANGUAGE_INSTRUCTION[language];
	const toneInstruction = RULE_TONE_INSTRUCTION[tone];
	const audioModeInstruction = RULE_AUDIO_MODE_INSTRUCTION[audioMode];
	const presetInstruction = RULE_PRESET_INSTRUCTION[normalizedVisualStyle];
	const manualStoryboardPlan = resolveManualStoryboardPlan(sceneBriefs);
	const creativePlan = manualStoryboardPlan
		? null
		: await resolveCreativeDirectionPlan({
				prompt,
				template,
				sceneCount,
				targetDurationSeconds,
				language,
				character,
				tone,
				visualStyle,
				audioMode,
				keepSourceAudioWhenAvailable,
				subtitleEnabled,
				ambienceTrackId,
				provider,
				openaiApiKey,
				falApiKey,
				lowQuality,
				traceGroupId,
				onTextGenerationLog,
			});
	const plannedScenes =
		manualStoryboardPlan ?? creativePlan?.plannedScenes ?? [];
	const manualStoryboardInstruction =
		formatManualStoryboardInstruction(sceneBriefs);
	const projectBibleInstruction = formatProjectBibleInstruction({
		cast,
		continuity,
	});
	const style =
		creativePlan?.style ??
		[
			VIDEO_TEMPLATE_STYLES[template],
			VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
		]
			.filter(Boolean)
			.join(", ");
	const continuityPack =
		creativePlan?.continuityPack ??
		buildPromptContinuityPackFromRules(prompt, normalizedVisualStyle);
	const characterInstruction =
		creativePlan?.characterInstruction ??
		buildCharacterInstructionFromRules(prompt, character, tone);
	const outputSettingsInstruction =
		creativePlan?.outputSettingsInstruction ??
		buildOutputSettingsInstruction({
			plannedScenes,
			targetDurationSeconds,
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

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1000));
		const fakeScenes = buildFakeDecompositionFromFallbacks({
			prompt,
			style,
			plannedScenes: plannedScenes,
			visualStyle: normalizedVisualStyle,
		}).map((scene) => ({
			...scene,
			narration: enforceNarrationCharacterLimit({
				narration: scene.narration,
				duration: scene.duration,
				language,
			}),
		}));
		const fakePackages = finalizeScenePromptPackages(
			fakeScenes.map((scene, index) => ({
				narration: scene.narration,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(plannedScenes[index]?.goal),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					plannedScenes[index]?.intent,
				),
				goal: plannedScenes[index]?.goal,
				intent: plannedScenes[index]?.intent,
				energy: plannedScenes[index]?.energy,
				ambience: plannedScenes[index]?.ambience,
			})),
			{
				style,
				character,
				cast,
				continuity,
				visualStyle,
				sourcePrompt: prompt,
				continuityTemplate: continuityPack.videoTemplate,
			},
		);
		return {
			scenes: fakeScenes.map((scene, index) => ({
				...scene,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(plannedScenes[index]?.goal),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					plannedScenes[index]?.intent,
				),
				imagePrompt: fakePackages[index]?.imagePrompt ?? scene.imagePrompt,
				videoPrompt: fakePackages[index]?.videoPrompt ?? scene.videoPrompt,
				promptQualityScore: fakePackages[index]?.promptQualityScore ?? null,
				promptQualityWarnings:
					fakePackages[index]?.promptQualityWarnings ?? null,
				promptRepairApplied: fakePackages[index]?.promptRepairApplied ?? null,
			})),
		};
	}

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
If your narration is under the target range, add one concrete visual or tension detail.
If your narration is over the hard max: cut sentences, not characters. Remove the least essential clause. Do not rephrase — shorten.`;
	const narrationDeliveryInstruction = subtitleEnabled
		? `NARRATION DELIVERY:
- Narration text may be used for voice-over or subtitles.
- Still make every scene understandable from the image and motion alone.`
		: `NARRATION DELIVERY:
- Subtitles are disabled, so narration text is internal planning metadata unless voice-over is enabled.
- Do not make the story depend on captions, title cards, readable signs, or on-screen writing.
- Put essential meaning into visible action, objects, expressions, composition, and camera movement.`;
	const atmosphericNarrationHint = [
		"pov",
		"dreamcore",
		"liminal",
		"weirdcore",
		"analog_horror",
		"archive_vhs",
		"ps2",
		"disposable_film",
	].includes(normalizedVisualStyle)
		? "ATMOSPHERIC NARRATION: Write 1–2 compact lines within the target range. Visceral and felt, not explained. No padding, no context-setting prose."
		: "";
	const narrativeStructureInstruction = usesNarrativeArcFromRules(
		normalizedVisualStyle,
	)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: `STRUCTURE:
ATMOSPHERE -> SPATIAL DETAIL -> EMOTIONAL SHIFT`;
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArcFromRules(normalizedVisualStyle)
				? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms`
				: `If tone is serious or dramatic:
- No modern references unless the user's prompt explicitly asks for them
- Stay grounded in concrete sensory detail
- For atmospheric presets, prefer visual precision and emotional coherence over explanation`
			: "";
	const styleTighteningRules = (() => {
		switch (normalizedVisualStyle) {
			case "science":
				return `If the preset is science:
- Every scene must unlock a visible mechanism, symptom, reaction, or consequence
- Avoid vague "the body reacts" or "science explains" phrasing
- Prefer concrete verbs, material changes, or body-state shifts over wonder language`;
			case "documentary":
				return `If the preset is documentary:
- The hook should start from a visible real-world oddity, gesture, tool, material, place, or proof
- Do not romanticize the subject too early
- Avoid lines about passion, beauty, craftsmanship, calm, or meaning unless they are earned by a concrete process beat
- Prefer tactile verbs and visible actions over admiration`;
			case "what_if":
				return `If the preset is what_if:
- Scene 1 must expose the changed premise immediately
- Each next scene should show one new visible consequence of that divergence
- Do not hide the alternate reality behind slow explanation`;
			case "mashup":
				return `If the preset is mashup:
- Scene 1 must make the crossover readable in one glance
- Keep one dominant collision of worlds, eras, or symbols per scene
- Avoid stacking multiple mashup ideas in the same beat`;
			case "absurd":
				return `If the preset is absurd:
- Keep the joke compact and visually legible
- Use one absurd contradiction or reaction per scene
- Avoid random nonsense and long setup lines`;
			case "dreamcore":
				return `If the preset is dreamcore:
- Favor empty or near-empty spaces, soft nostalgia, and emotionally strange stillness
- Avoid turning the mood into explicit horror
- Keep the narration light and image-first`;
			case "liminal":
				return `If the preset is liminal:
- Favor transitional architecture, silence, and familiarity gone slightly wrong
- Avoid loud reveals or busy scene descriptions
- Keep the wording sparse, precise, and eerie`;
			case "weirdcore":
				return `If the preset is weirdcore:
- Use one coherent broken-logic detail per scene
- Keep the weirdness readable, not muddy
- Favor odd signs, rules, or childlike wrongness over generic chaos`;
			case "analog_horror":
				return `If the preset is analog_horror:
- Treat each scene like degraded evidence
- Reveal one new anomaly, clue, or implied threat at a time
- Avoid gore-forward writing or glossy cinematic beauty`;
			case "archive_vhs":
				return `If the preset is archive_vhs:
- Treat the video like recovered footage or a dated recording
- Keep the documentary credibility strong
- Favor clue, record, timestamp, or broadcast logic over pure atmosphere`;
			case "ps2":
				return `If the preset is ps2:
- Make the world feel like a forgotten playable level
- Favor low-poly emptiness, fog, and simple memorable landmarks
- Avoid ultra-realistic or modern-polish language`;
			case "disposable_film":
				return `If the preset is disposable_film:
- Keep the feeling candid, flash-lit, imperfect, and lived-in
- Favor real moments over polished compositions
- Avoid luxury-ad language or over-controlled staging`;
			case "editorial":
				return `If the preset is editorial:
- Keep every scene intentionally styled and composed
- Favor silhouette, light, fabric, texture, attitude, or gesture as the dominant beat
- Avoid generic documentary phrasing and stock-photo wording`;
			default:
				return "";
		}
	})();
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
	const directorPlanInstructions = directorScenePlan
		.map(
			(scene) =>
				`- Scene ${scene.order}: ${scene.goal}; locked user beat=${scene.userBeat || "none"}; visual beat=${scene.visualBeat || scene.goal}; reveal=${scene.reveal || scene.goal}; duration ${scene.duration}s; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${scene.forbidden.join("; ") || "None"}`,
		)
		.join("\n");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${audioModeInstruction}

${outputSettingsInstruction}

${emotionalVisualInstruction}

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

${characterInstruction}

TYPE-SPECIFIC DIRECTION:
- ${getPlanningBiasInstructionFromRules(normalizedVisualStyle)}
- Continuity focus: ${continuityPack.continuityFocus}
- Required elements: ${continuityPack.requiredElements.join("; ")}
- Forbidden elements: ${continuityPack.forbiddenElements.join("; ")}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${directorPlanInstructions}
- Respect the target duration for each scene
- Do not change the story, order, reveal, or payoff from the locked plan
- Each scene's locked user beat must appear in that scene's narration or media prompts when it is not "none"
- The final scene must resolve the locked final reveal from the director plan, even if there is also a visual discovery before it
- Early scenes should hook fast, middle scenes should explain or escalate, final scene should land clearly
- Treat intent, energy, and ambience as mandatory directing constraints, not optional inspiration
- Keep the same world logic across scenes while letting the intensity progress

---

STEP 2 — NARRATION:
${narrationLengthInstruction}
${narrationDeliveryInstruction}
${atmosphericNarrationHint ? `\n${atmosphericNarrationHint}\n` : ""}
${RULE_NARRATION_FEW_SHOT}

${RULE_GLOBAL_NARRATION_RULES}

${RULE_SCENE_CONTINUITY_RULES}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable
- Make the first line of scene 1 feel immediately scroll-stopping
- Prefer direct statements over intro phrases or throat-clearing
- Avoid generic openings like "Voici", "Imagine", "Dans cette scène", "On voit"
- If the topic is historical or factual, anchor scenes with named actors, places, dates, institutions, or concrete mechanisms whenever possible
- If the tone is humor, keep the joke compact and built on a real contrast, not random chaos

${narrativeStructureInstruction}

${toneSpecificNarrationRules}
${styleTighteningRules}

---

STEP 3 — SCENE KEYWORD:
- Write 1 compact visual keyword string in English
- 4 to 12 words maximum
- This is NOT a full image prompt and NOT a sentence
- Use comma-separated concrete visual elements only
- Focus on the strongest scene anchor: place, subject, decay/material/detail, or discovery
- Make the scene intent, energy, and ambience obvious through concrete nouns
- Good example: "destroyed luxury salon, decayed furniture, wet wood paneling"
- Bad example: "a cinematic image showing the main subject in a dramatic atmosphere"
- Never copy instructions, templates, or meta prompt language
- No camera directions
- No full action sentence
- No style string
- No quotation marks

STEP 4 — STRUCTURED VISUAL FIELDS:
- visualSubject: 3 to 10 words, English, the dominant thing the viewer should see first
- discoveryPoint: 3 to 12 words, English, the specific clue / reveal / anomaly that makes this scene worth watching
- motionBeat: 4 to 12 words, English, one concise filmable move or reveal beat
- locationAnchor: 3 to 12 words, English, the exact place or sub-space keeping scene continuity grounded
- transitionType: choose exactly one of: enter, approach, observe, discover, escalate, reveal, payoff
- Keep all five fields compact and concrete
- No full sentences, no meta instructions, no style prose
${expectedSceneSignalFieldsInstruction}

STEP 5 — FINAL MEDIA PROMPTS:
- imagePrompt: write a complete English prompt for the still image generator.
  It must include the scene-specific place, subject, reveal/detail, mood, and visual readability.
  It must preserve the creative bible's relevant must-preserve detail.
  It must NOT be a generic style prompt.
  It must not ask for captions, title cards, subtitles, UI overlays, or readable text unless the user's prompt explicitly requested visible writing.
- videoPrompt: write a complete English prompt for the image-to-video model.
  It should focus on one filmable camera move or action beat.
  It must preserve the same scene-specific reveal/detail as the imagePrompt.
  Keep it motion-first and concise; do not overload it with full lighting/material style lists.
- Do not let the type write the story. For example, POV means first-person filming grammar, not mandatory flashlight/door/monster content unless the user asked for those.

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, sceneKeyword, visualSubject, discoveryPoint, motionBeat, locationAnchor, transitionType, sceneSignals, imagePrompt, videoPrompt, duration
- Avoid repeating the same wording across scenes
- Before finalizing, self-check that every scene has a distinct purpose, distinct visual beat, distinct narration beat, distinct sceneKeyword, distinct discoveryPoint, distinct imagePrompt, and distinct videoPrompt

Return JSON with ${resolvedSceneCount} scenes.`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		temperature: 0.7,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	if (!raw) return { scenes: [], userError: "No response" };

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
		const fallbackScenes = buildFakeDecompositionFromFallbacks({
			prompt,
			style,
			plannedScenes: directorScenePlan,
			visualStyle: normalizedVisualStyle,
		}).map((scene) => ({
			...scene,
			narration: enforceNarrationCharacterLimit({
				narration: scene.narration,
				duration: scene.duration,
				language,
			}),
		}));
		const fallbackPackages = finalizeScenePromptPackages(
			fallbackScenes.map((scene, index) => ({
				narration: scene.narration,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(
					directorScenePlan[index]?.goal,
				),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					directorScenePlan[index]?.intent,
				),
				goal: directorScenePlan[index]?.goal,
				intent: directorScenePlan[index]?.intent,
				energy: directorScenePlan[index]?.energy,
				ambience: directorScenePlan[index]?.ambience,
			})),
			{
				style,
				character,
				visualStyle,
				sourcePrompt: prompt,
				continuityTemplate: continuityPack.videoTemplate,
			},
		);
		return {
			scenes: fallbackScenes.map((scene, index) => ({
				...scene,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(
					directorScenePlan[index]?.goal,
				),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					directorScenePlan[index]?.intent,
				),
				imagePrompt: fallbackPackages[index]?.imagePrompt ?? scene.imagePrompt,
				videoPrompt: fallbackPackages[index]?.videoPrompt ?? scene.videoPrompt,
				promptQualityScore: fallbackPackages[index]?.promptQualityScore ?? null,
				promptQualityWarnings:
					fallbackPackages[index]?.promptQualityWarnings ?? null,
				promptRepairApplied:
					fallbackPackages[index]?.promptRepairApplied ?? null,
			})),
		};
	}

	const sceneBlueprints = directorScenePlan.map((plannedScene, index) => {
		const s = parsed.scenes?.[index];
		const fallbackScene = buildFallbackSceneContentFromFallbacks(
			prompt,
			plannedScene,
			style,
			normalizedVisualStyle,
		);
		const sceneContinuityContext = buildSceneContinuityContext(
			plannedScenes,
			index,
			normalizedVisualStyle,
		);
		const order = typeof s?.order === "number" ? s.order : plannedScene.order;
		const duration: 5 | 7 | 10 =
			s?.duration === 5 || s?.duration === 7 || s?.duration === 10
				? s.duration
				: plannedScene.duration;
		const useFallbackForQuality = violatesTypeQualityFromValidation(
			normalizedVisualStyle,
			s,
		);
		const narration = enforceNarrationCharacterLimit({
			narration: useFallbackForQuality
				? fallbackScene.narration
				: (normalizeSceneNarrationFromValidation(s?.narration) ??
					fallbackScene.narration),
			duration,
			language,
		});
		const selectedSceneKeyword = useFallbackForQuality
			? normalizeCompactPromptField(fallbackScene.imagePrompt)
			: (normalizeSceneKeywordFromValidation(s?.sceneKeyword) ??
				normalizeSceneKeywordFromValidation(s?.imagePrompt) ??
				normalizeCompactPromptField(fallbackScene.imagePrompt));
		return {
			id: randomUUID(),
			order,
			storyboardSceneId: sceneBriefs?.[index]?.id ?? null,
			characterIds: sceneBriefs?.[index]?.characterIds ?? [],
			narration,
			sceneKeyword: selectedSceneKeyword,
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
			sceneSignals: deriveSceneSignals({
				narration,
				sceneKeyword: selectedSceneKeyword,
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
				sceneSignals: normalizeSceneSignals(s?.sceneSignals),
				goal: plannedScene.goal,
				intent: plannedScene.intent,
				energy: plannedScene.energy,
				ambience: plannedScene.ambience,
				sourcePrompt: prompt,
				visualStyle,
			}),
			goal: plannedScene.goal,
			intent: plannedScene.intent,
			energy: plannedScene.energy,
			ambience: plannedScene.ambience,
			imagePrompt: useFallbackForQuality
				? null
				: normalizeMediaPrompt(s?.imagePrompt),
			videoPrompt: useFallbackForQuality
				? null
				: normalizeMediaPrompt(s?.videoPrompt),
			duration,
			sceneContinuityContext,
		};
	});

	const promptPackages = finalizeScenePromptPackages(
		sceneBlueprints.map((scene) => ({
			narration: scene.narration,
			sceneKeyword: scene.sceneKeyword,
			visualSubject: scene.visualSubject,
			discoveryPoint: scene.discoveryPoint,
			motionBeat: scene.motionBeat,
			locationAnchor: scene.locationAnchor,
			transitionType: scene.transitionType,
			sceneSignals: scene.sceneSignals,
			imagePrompt: scene.imagePrompt,
			videoPrompt: scene.videoPrompt,
			goal: scene.goal,
			intent: scene.intent,
			energy: scene.energy,
			ambience: scene.ambience,
		})),
		{
			style,
			character,
			cast,
			continuity,
			visualStyle,
			sourcePrompt: prompt,
			continuityTemplate: continuityPack.videoTemplate,
		},
	);

	const scenes: DecomposedScene[] = sceneBlueprints.map((scene, index) => ({
		id: scene.id,
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId ?? null,
		characterIds: sceneBriefs?.[index]?.characterIds ?? [],
		narration: scene.narration,
		sceneKeyword: scene.sceneKeyword,
		visualSubject: scene.visualSubject,
		discoveryPoint: scene.discoveryPoint,
		motionBeat: scene.motionBeat,
		locationAnchor: scene.locationAnchor,
		transitionType: scene.transitionType,
		sceneSignals: scene.sceneSignals,
		imagePrompt:
			promptPackages[index]?.imagePrompt ??
			buildImagePromptFromScene(scene, {
				style,
				character,
				cast,
				continuity,
				sceneCharacterIds: sceneBriefs?.[index]?.characterIds ?? [],
				visualStyle,
				sourcePrompt: `${prompt}. ${scene.sceneContinuityContext}`,
			}),
		videoPrompt:
			promptPackages[index]?.videoPrompt ??
			buildVideoPromptFromScene(scene, {
				cast,
				continuity,
				sceneCharacterIds: sceneBriefs?.[index]?.characterIds ?? [],
				visualStyle: normalizedVisualStyle,
				sourcePrompt: `${prompt}. ${scene.sceneContinuityContext}`,
				continuityTemplate: continuityPack.videoTemplate,
			}),
		duration: scene.duration,
		promptQualityScore: promptPackages[index]?.promptQualityScore ?? null,
		promptQualityWarnings: promptPackages[index]?.promptQualityWarnings ?? null,
		promptRepairApplied: promptPackages[index]?.promptRepairApplied ?? null,
	}));

	return { scenes };
}
