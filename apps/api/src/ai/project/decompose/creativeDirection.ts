import { randomUUID } from "node:crypto";
import {
	normalizeVideoVisualStyle,
	type ProjectLanguage,
	type SceneCountOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoAudioMode,
	type VideoCharacter,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import { tryParseJson } from "./helpers";
import {
	buildEmotionalVisualInstruction,
	buildOutputSettingsInstruction,
	buildStoryboardLanguageInstruction,
	formatCreativeDirectionForPrompt,
	normalizeCreativeDirectionPayload,
	normalizeDirectorScenePlan,
	type ParsedCreativeDirection,
} from "./helpers";
import {
	buildCharacterInstruction,
	getNarrativeRoleDurationGuidance,
	buildNarrativeRoleInstruction,
	buildPromptContinuityPack,
	buildTitleRules,
	resolveScenePlan,
} from "./index";
import { buildStoryboardStyleGuide } from "./styleGuides";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";

export interface StoryboardPromptOptions {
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
	anthropicApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

export interface ResolvedCreativeDirectionPlan {
	traceGroupId: string;
	style: string;
	continuityPack: ReturnType<typeof buildPromptContinuityPack>;
	plannedScenes: ReturnType<typeof resolveScenePlan>;
	directorScenePlan: ReturnType<typeof normalizeDirectorScenePlan>;
	creativeDirection: ReturnType<typeof normalizeCreativeDirectionPayload> & {
		scenes: ReturnType<typeof normalizeDirectorScenePlan>;
	};
	creativeDirectionPrompt: string;
	outputSettingsInstruction: string;
	emotionalVisualInstruction: string;
	normalizedVisualStyle: ReturnType<typeof normalizeVideoVisualStyle>;
	characterInstruction: string;
}

export async function resolveCreativeDirectionPlan(
	params: StoryboardPromptOptions,
): Promise<ResolvedCreativeDirectionPlan> {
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
		anthropicApiKey,
		lowQuality = false,
		traceGroupId = randomUUID(),
		onTextGenerationLog,
	} = params;
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const style =
		normalizedVisualStyle === "street_interview"
			? VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle]
			: [VIDEO_TEMPLATE_STYLES[template], VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle]]
					.filter(Boolean)
					.join(", ");
	const continuityPack = buildPromptContinuityPack(
		prompt,
		normalizedVisualStyle,
	);
	const plannedScenes = resolveScenePlan(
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
			`- Scene ${scene.order}: ${scene.duration}s LOCKED, narrativeRole=${scene.narrativeRole}, intent=${scene.intent}, baseline role=${scene.goal}, duration guidance=${getNarrativeRoleDurationGuidance(scene.narrativeRole ?? scene.goal)}`,
	)
	.join("\n")}

${buildTitleRules(normalizedVisualStyle)}

${buildNarrativeRoleInstruction(normalizedVisualStyle)}

${buildStoryboardStyleGuide(normalizedVisualStyle, tone)}

Rules:
- The user's prompt has priority over all style defaults.
- Use the selected type only as filming grammar.
- Do not invent a different final reveal.
- Do not add category tropes unless the user asked for them.
- Extract concrete must-preserve details: place, object, character, mood, reveal, transformation, and specific sequence.
- Build exactly ${resolvedSceneCount} scene briefs.
- Keep the locked duration for every scene. Do not lengthen or shorten any scene.
- Each scene brief must preserve one concrete beat from the user's prompt when possible.
- Each scene brief should read like a filmable beat, not a vague summary.
- Each scene must carry its baseline role into narrativeRole. Prefer the exact narrativeRole listed above for that scene.
- The storyboardBrief, userBeat, and reveal must make the narrativeRole obvious enough that a later scriptwriter cannot flatten it into a plain visual caption.
- When the user's prompt contains people, relationships, blocking, or emotion, mention who is there, what visibly happens, and what changes in that moment.
- Prefer "she opens the letter, reads three words, then folds it back without a sound" over "she receives unexpected news".
- Prefer "they walk through the empty apartment one last time, running fingers along the bare walls" over "emotional farewell".
- If the user clearly mentions vulnerable people, family separation, abandonment, fear, or loss, preserve those human stakes as written. Do not reduce a people-focused brief to only empty streets or props.
- The final scene must land the user's real payoff, not a generic category payoff.
- For scenes involving explosions, destruction, combat, disasters, collapses, or physical violence: always include "no physical harm depiction" and "no bodies in motion" in that scene's forbidden array.
- For large-scale physical events (explosions, collapses, floods, fires visible from outside): include at least one scene showing the event from an exterior wide angle — the scale of the event itself, not only its effect on characters. This exterior shot can be short (3–5s) and placed just before or during the moment of impact.
- Keep everything concise and useful for the next prompter call.
- Generate 6 to 10 concise social hashtags for TikTok/Reels/Shorts. They must be relevant to the actual video idea, include no spaces, include no accents, and start with #.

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
  "videoTitle": string — see TITLE RULES above,
  "socialHashtags": string[],
  "scenes": [
    {
      "order": number,
      "duration": 3 | 5 | 7 | 10,
      "narrativeRole": string,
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
		anthropicApiKey,
		temperature: 0.6,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	const parsedCreativeDirection =
		tryParseJson<ParsedCreativeDirection>(creativeDirectionRaw);
	const directorScenePlan = normalizeDirectorScenePlan(
		parsedCreativeDirection,
		plannedScenes,
		{ lockDurations: true },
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
		characterInstruction: buildCharacterInstruction(
			prompt,
			character,
			tone,
			normalizedVisualStyle,
		),
	};
}

export function mapStoryboardScenesFromPlan(
	plan: ResolvedCreativeDirectionPlan,
): StoryboardSceneBrief[] {
	return plan.directorScenePlan.map((scene) => ({
		id: randomUUID(),
		order: scene.order,
		duration: scene.duration,
		brief: scene.storyboardBrief,
		narrativeRole: scene.narrativeRole || undefined,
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
	}));
}
