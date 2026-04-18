import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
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
	buildPromptContinuityPack,
	buildSceneContinuityContext,
	GLOBAL_NARRATION_RULES,
	getPlanningBiasInstruction,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION,
	resolveScenePlan,
	SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION,
	usesNarrativeArc,
} from "./index";
import {
	findWeakSceneBlueprints,
	getWeakSceneReasons,
	hasUsableStructuredScene,
	type ParsedScene,
	type SceneBlueprint,
} from "./quality";
import { buildExpectedSceneSignalFieldsInstruction } from "./signalFields";
import {
	normalizeSceneKeyword,
	normalizeSceneNarration,
	violatesTypeQuality,
} from "./validation";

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
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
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
		cast = [],
		continuity = null,
		provider,
		openaiApiKey,
		falApiKey,
		lowQuality = false,
		traceGroupId,
		onTextGenerationLog,
		creativePlan,
	} = options;

	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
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
		buildCharacterInstruction(prompt, character, tone);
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
	const narrativeStructureInstruction = usesNarrativeArc(normalizedVisualStyle)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: `STRUCTURE:
ATMOSPHERE -> SPATIAL DETAIL -> EMOTIONAL SHIFT`;
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArc(normalizedVisualStyle)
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
- ${getPlanningBiasInstruction(normalizedVisualStyle)}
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
${NARRATION_FEW_SHOT}

${GLOBAL_NARRATION_RULES}

${SCENE_CONTINUITY_RULES}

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
- shotIntent: 5 to 14 words, English, what the shot is trying to communicate dramatically
- startingFrame: 4 to 12 words, English, the visible state at the start of the shot
- turningPoint: 4 to 14 words, English, the change or interruption happening inside the shot
- endingFrame: 4 to 12 words, English, the final image or emotion the shot should land on
- cameraFeel: 3 to 8 words, English, generic camera energy only
- dramaticFocus: 3 to 8 words, English, the human or dramatic tension to hold onto
- Keep the core five fields compact and concrete
- Keep these six cinematic fields compact and concrete
- No full sentences, no meta instructions, no style prose
- Do not invent props, gestures, or mini-events that are not present in the user's prompt, storyboard brief, or obvious immediate implication of the beat
- Use these fields to express scene grammar, not to create new story content
${expectedSceneSignalFieldsInstruction}

STEP 5 — FINAL MEDIA PROMPTS:

imagePrompt rules:
- Write a complete English prompt for the still image generator.
- Lead with the dominant visual subject, then composition, lighting, material/surface detail, environment, and mood.
- This frame will be the exact input to the video model — every element you describe must be physically consistent with what the video model will animate.
- Do not describe motion or time; describe only what the frame looks like at the start of the shot.

videoPrompt rules:
- Write a complete English prompt for the image-to-video model.
- The video model animates the exact frame produced by imagePrompt — do not add objects, characters, or locations that are not already in the imagePrompt.
- If a character or subject faces a specific direction in imagePrompt, keep that consistent in videoPrompt.
- Focus on: one camera move, the visible action or change, and the emotional beat the motion should land on.
- MOTION BUDGET — scale camera motion to the scene duration:
  - 5s scenes: static frame, micro-zoom, or very slow push only. No wide sweeps or multi-phase moves.
  - 7s scenes: gentle tracking, slow dolly, or moderate pan. One clean motion that serves the beat.
  - 10s scenes: full camera move allowed (dolly, orbit, crane reveal). Motion must still be in service of the scene beat, not filling time.
- Do not let the type write the story.

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, sceneKeyword, visualSubject, discoveryPoint, motionBeat, locationAnchor, transitionType, shotIntent, startingFrame, turningPoint, endingFrame, cameraFeel, dramaticFocus, sceneSignals, imagePrompt, videoPrompt, duration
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
			const duration: 5 | 7 | 10 =
				s?.duration === 5 || s?.duration === 7 || s?.duration === 10
					? s.duration
					: plannedScene.duration;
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
			return {
				id: `scene-${traceGroupId}-${index + 1}`,
				order,
				storyboardSceneId: sceneBriefs?.[index]?.id ?? null,
				characterIds: sceneBriefs?.[index]?.characterIds ?? [],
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
				sceneSignals: normalizeSceneSignals(s?.sceneSignals),
				goal: plannedScene.goal,
				intent: plannedScene.intent,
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
				duration,
				sceneContinuityContext,
				useFallbackForQuality,
			};
		});

	let sceneBlueprints = buildSceneBlueprints(parsed);
	let weakSceneBlueprints = findWeakSceneBlueprints(sceneBlueprints, language);

	if (weakSceneBlueprints.length) {
		const qualityRetryRaw = await generateJsonText({
			systemPrompt,
			userPrompt: `Prompt: ${prompt}

The previous decomposition returned valid JSON, but some scenes were still too weak or incomplete.
Regenerate the FULL JSON for all ${resolvedSceneCount} scenes.
Keep the same story, same chronology, same scene count, and same durations.
Strengthen the weak scenes without inventing a new story.

Weak scenes to repair:
${weakSceneBlueprints
	.map((scene) => {
		const index = Math.max(0, scene.order - 1);
		const brief =
			sceneBriefs?.[index]?.brief ?? directorScenePlan[index]?.storyboardBrief;
		const reasons = getWeakSceneReasons({ scene, language }).join("; ");
		return `- Scene ${scene.order}: ${brief}\n  Issues: ${reasons}`;
	})
	.join("\n")}

Return strictly valid JSON only.`,
			provider,
			traceGroupId,
			requestKind: "quality_retry",
			openaiApiKey,
			falApiKey,
			temperature: 0.4,
			lowQuality,
			onLog: onTextGenerationLog,
		});
		const qualityRetryParsed =
			tryParseJson<ParsedDecomposeResponse>(qualityRetryRaw);
		if (qualityRetryParsed && (qualityRetryParsed.scenes?.length ?? 0) === resolvedSceneCount) {
			sceneBlueprints = buildSceneBlueprints(qualityRetryParsed);
			weakSceneBlueprints = findWeakSceneBlueprints(sceneBlueprints, language);
		}
	}

	const invalidScene = weakSceneBlueprints[0];
	if (invalidScene) {
		return {
			userError: `Scene ${invalidScene.order} from decomposition was too weak or incomplete after retry.`,
		};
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
