import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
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
} from "../../textGeneration";
import {
	buildBriefAnalysisDirectionInstruction,
	isStreetInterviewBrief,
	isVlogBrief,
} from "../rules/briefProductionRules";
import type { ResolvedCreativeDirectionPlan } from "../storyboard/creativeDirection";
import {
	buildEmotionalVisualInstruction,
	buildOutputSettingsInstruction,
	normalizeMediaPrompt,
	tryParseJson,
} from "../utils/helpers";
import {
	formatCreativeDirectionForPrompt,
	normalizeCreativeDirectionPayload,
	type ParsedCreativeDirection,
} from "../utils/creativeDirection";
import {
	formatManualStoryboardInstruction,
	formatProjectBibleInstruction,
	resolveManualStoryboardPlan,
} from "../utils/storyboard";
import {
	AUDIO_MODE_INSTRUCTION,
	buildCharacterInstruction,
	buildContinuityRule,
	buildCtaNarrationRule,
	buildNarrativeRoleInstruction,
	buildPromptContinuityPack,
	buildScene1HookRule,
	buildStyleSpecificNarrationRules,
	GLOBAL_NARRATION_RULES,
	getNarrativeRoleDurationGuidance,
	INTENT_NARRATION_EXAMPLES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	resolveScenePlan,
} from "../index";
import {
	generateSceneImagePrompts,
	generateSceneVideoPrompts,
} from "../media/mediaPromptWriter";
import {
	findHighRiskSceneBlueprints,
	type SceneBlueprint,
} from "../quality/sceneQuality";
import { rewriteHighRiskScenePrompts } from "./safetyRewrite";
import {
	buildNarrationDeliveryInstruction,
	buildNarrationLengthInstruction,
	buildNarrationStructureInstruction,
	buildStreetInterviewSpeechInstruction,
	buildToneSpecificNarrationRules,
	buildVlogSpeechInstruction,
} from "./scriptPrompt";
import { buildFormatCreativeRules } from "../rules/storyboardFormatRules";
import {
	buildSceneBlueprintsFromResponse,
	type ParsedDecomposeResponse,
} from "./structuredFields";
import { generateVisualConsistencyBible } from "./visualConsistencyBible";
import { rewriteVlogNarrationsAsSpeech } from "./vlogSpeech";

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
	casting?: ProjectCharacterProfile[];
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
		casting = [],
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
	const isStreetInterview = isStreetInterviewBrief(briefAnalysis, visualStyle);
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const audioModeInstruction = AUDIO_MODE_INSTRUCTION[audioMode];
	const manualStoryboardPlan = resolveManualStoryboardPlan(sceneBriefs);
	const plannedScenes =
		manualStoryboardPlan ??
		creativePlan?.plannedScenes ??
		resolveScenePlan(
			prompt,
			normalizedVisualStyle,
			targetDurationSeconds as never,
			sceneCount as never,
			{
				isVlog,
				productionProfile: briefAnalysis?.productionProfile ?? null,
			},
		);
	const manualStoryboardInstruction =
		formatManualStoryboardInstruction(sceneBriefs);
	const projectBibleInstruction = formatProjectBibleInstruction({
		casting,
		continuity,
	});
	const generatedStyle = [
		briefAnalysis?.productionProfile.formatGrammar,
		...(briefAnalysis?.productionProfile.cameraGrammar ?? []).slice(0, 2),
	]
		.map((value) => value?.trim())
		.filter(Boolean)
		.join(", ");
	const style =
		creativePlan?.style ??
		[template, generatedStyle || normalizedVisualStyle].filter(Boolean).join(", ");
	const continuityPack =
		creativePlan?.continuityPack ??
		buildPromptContinuityPack();
	const characterInstruction =
		creativePlan?.characterInstruction ??
		buildCharacterInstruction(prompt, character, tone, normalizedVisualStyle, {
			isVlog,
			briefAnalysis,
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
	const narrationLengthInstruction = buildNarrationLengthInstruction({
		plannedScenes,
		language,
	});
	const narrationDeliveryInstruction = buildNarrationDeliveryInstruction({
		subtitleEnabled,
	});
	const streetInterviewSpeechInstruction =
		buildStreetInterviewSpeechInstruction({ isStreetInterview });
	const vlogSpeechInstruction = buildVlogSpeechInstruction({
		isVlog,
		isStreetInterview,
	});
	const narrativeStructureInstruction = buildNarrationStructureInstruction();
	const toneSpecificNarrationRules = buildToneSpecificNarrationRules(tone);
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
	const hasCtaScene = directorScenePlan.some(
		(scene) => ((scene as { storyPhase?: string }).storyPhase ?? "build") === "cta",
	);
	const finalResolutionInstruction = hasCtaScene
		? "- Scenes marked storyPhase=cta must resolve the locked reveal while opening a specific social question, dilemma, contradiction, or comment loop."
		: "- The final scene must respect the locked final reveal, payoff, or ending beat from the director plan.";
	const directorPlanInstructions = directorScenePlan
		.map((scene) => {
			const rawStoryPhase =
				(scene as { storyPhase?: string }).storyPhase ?? "build";
			return `- Scene ${scene.order}: ${scene.goal}; narrativeRole=${scene.narrativeRole || "none"}; storyPhase=${rawStoryPhase}; locked user beat=${scene.userBeat || "none"}; visual beat=${scene.visualBeat || scene.goal}; reveal=${scene.reveal || scene.goal}; LOCKED duration ${scene.duration}s; duration guidance=${getNarrativeRoleDurationGuidance(scene.narrativeRole || scene.goal)}; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${scene.forbidden.join("; ") || "None"}`;
		})
		.join("\n");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${audioModeInstruction}

${outputSettingsInstruction}

${emotionalVisualInstruction}

${briefAnalysisInstruction}

${manualStoryboardInstruction}

${projectBibleInstruction}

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
- Continuity focus: ${continuityPack.continuityFocus}
- Required elements: ${continuityPack.requiredElements.join("; ")}
- Forbidden elements: ${continuityPack.forbiddenElements.join("; ")}
${buildNarrativeRoleInstruction(normalizedVisualStyle, briefAnalysis)}

${buildFormatCreativeRules(normalizedVisualStyle, briefAnalysis)}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${directorPlanInstructions}
- Respect the locked duration for each scene. Do not change any duration.
- Do not change the story, order, reveal, or payoff from the locked plan
- Each scene's locked user beat must appear in that scene's narration or media prompts when it is not "none"
${finalResolutionInstruction}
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

${buildStyleSpecificNarrationRules(normalizedVisualStyle)}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable
- Make the first line of scene 1 feel immediately scroll-stopping
- Do not write narration as a plain visual caption. The narration must add meaning, stakes, irony, explanation, or a reframe that the image alone does not already provide.
- Prefer direct statements over intro phrases or throat-clearing
- WHAT-IF EVIDENCE NARRATION — for what_if or mashup scenes with narrativeRole containing "Evidence", "Context Bridge", or "Divergence": a location tag alone ("Dans la grande salle", "Dans les rues", "Dans l'observatoire") is NOT narration. The narration must name the specific impossible invention, practice, or consequence visible in that scene AND state what it means. BAD: "Dans la grande salle." GOOD: "Des engrenages calculent à la place des scribes. La bibliothèque traite mille requêtes par jour." BAD: "Dans les rues d'Alexandrie." GOOD: "Les aqueducs se régulent seuls. Personne ne tourne les vannes."
- OPEN LOOP — For build and escalation scenes, end the narration on something unresolved unless the briefAnalysis production rules explicitly ask for a closed joke/result beat. Do NOT summarize what just happened — make the viewer feel the next scene is inevitable. BAD: "Le gorille a esquivé." ← closes the loop. GOOD: "Le gorille recule. Pas assez." ← the next scene is already implied.
- Avoid generic openings like "Voici", "Imagine", "Dans cette scène", "On voit"
- NARRATION FROM BEAT — the narration must reference the specific named object, place, or action from the locked user beat for that scene. If the user beat mentions a photograph with a child's face, the narration must name it — not write "l'humidité imprègne la combinaison". Thin atmospheric captions are forbidden when the user beat contains a concrete named detail. BAD user beat: "Je touche l'or" → thin narration acceptable. GOOD user beat: "Je retourne le lingot — REICHSBANK · 1944 · 12,5 KG gravé sur la face" → narration MUST name the engraving, the weight, or the year.
- REVEAL/PAYOFF NARRATION — for scenes with intent=reveal, intent=payoff, or storyPhase=payoff: physical transition descriptions ("l'eau se calme", "le courant retombe", "la pression diminue") are NOT narration — they are at most a subordinate clause. The FIRST main clause must name what IS there. The viewer can see the transition happen — they need the narration to tell them what they are SEEING. BAD: "Le courant faiblit, la pression retombe sur mes épaules." for a gold discovery scene — the gold is not mentioned. GOOD: "Des lingots. Des dizaines. Alignés dans des caisses ouvertes, intacts depuis 1944." GOOD: "Il y en a partout. De l'or. Des caisses du sol au plafond." BAD: "Le lingot pèse lourd dans ma main, la surface glacée glisse sous mes doigts." for a scene where the REICHSBANK engraving is the payoff. GOOD: "REICHSBANK. 1944. Douze kilos cinq. La croix gammée gravée dans l'or."
- If the topic is historical or factual, anchor scenes with named actors, places, dates, institutions, or concrete mechanisms whenever possible
- If the tone is humor, keep the joke compact and built on a real contrast, not random chaos

${narrativeStructureInstruction}

${hasCtaScene ? buildCtaNarrationRule(normalizedVisualStyle, { isVlog }) : ""}

${toneSpecificNarrationRules}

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
- sceneSignals: optional object with compact keys only when the briefAnalysis production contract or scene itself makes them useful. Prefer narrativeRole, contentWarning, or one short scene-specific signal over style-family boilerplate.

CHARACTER PRESENCE:
- Character presence is a narrative choice — not every scene requires characters.
- For each scene, output a characterIds array containing only the IDs of characters actually visible in that scene.
- Use characterIds: [] for atmospheric shots, wide establishing exteriors, environmental close-ups, or any scene where no specific character needs to be present.
- Only include a character ID if that character is an active or visible element in the imagePrompt.
- Available character IDs come from the casting provided in the project bible. If no casting exists, always use [].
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

	let sceneBlueprints = buildSceneBlueprintsFromResponse({
		response: parsed,
		directorScenePlan,
		plannedScenes,
		sceneBriefs,
		traceGroupId,
		language,
		normalizedVisualStyle,
	});
	const structurallyBrokenScene = sceneBlueprints.find(
		(scene) => scene.useFallbackForQuality,
	);
	if (structurallyBrokenScene) {
		return {
			userError: `Scene ${structurallyBrokenScene.order} from decomposition is missing the structured visual fields required for generation.`,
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
	const consistencyBible = await generateVisualConsistencyBible(sceneBlueprints, {
		casting,
		continuity,
		provider,
		traceGroupId,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		lowQuality,
		onLog: onTextGenerationLog,
	});

	// Phase 2 — generate image and video prompts from the finalised structure.
	// These are separate LLM calls so each model task stays focused.
	const mediaPromptOptions = {
		sceneBlueprints,
		sourcePrompt: prompt,
		visualStyle,
		template,
		language,
		casting,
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
	};
	const [imageResults, videoResults] = await Promise.all([
		generateSceneImagePrompts(mediaPromptOptions),
		generateSceneVideoPrompts(mediaPromptOptions),
	]);

	if (imageResults || videoResults) {
		sceneBlueprints = sceneBlueprints.map((scene) => {
			const image = imageResults?.get(scene.order);
			const video = videoResults?.get(scene.order);
			if (!image && !video) return scene;
			const generatedCharacterIds = image?.characterIds ?? video?.characterIds;
			const rawVideo = video
				? normalizeMediaPrompt(video.videoPrompt)
				: undefined;
			return {
				...scene,
				imagePrompt: image
					? (normalizeMediaPrompt(image.imagePrompt) ?? scene.imagePrompt)
					: scene.imagePrompt,
				imagePromptReady:
					image && normalizeMediaPrompt(image.imagePrompt) != null
						? true
						: scene.imagePromptReady,
				// Clause clamp is applied pre-resolve inside generateSceneVideoPrompts —
				// do not re-clamp here or the post-resolution comma count (inflated by
				// CHARACTER[id] expansions) will truncate real action beats.
				videoPrompt: rawVideo ?? scene.videoPrompt,
				characterIds: scene.characterIds?.length
					? scene.characterIds
					: generatedCharacterIds !== undefined
						? generatedCharacterIds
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
