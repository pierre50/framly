import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type StoryboardSceneBrief,
	type VideoAudioMode,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import type { ResolvedCreativeDirectionPlan } from "../storyboard/creativeDirection";
import { normalizeMediaPrompt } from "../utils/helpers";
import { buildPromptContinuityPack } from "../index";
import { generateSceneMediaPrompts } from "../media/mediaPromptWriter";
import {
	findHighRiskSceneBlueprints,
	type SceneBlueprint,
} from "../quality/sceneQuality";
import { rewriteHighRiskScenePrompts } from "./safetyRewrite";
import {
	buildSceneContinuityContext,
	inferStoryPhase,
} from "../index";
import {
	normalizeTransitionType,
	normalizeCompactPromptField,
} from "../utils/helpers";
import type { StoryPhase } from "../quality/sceneQuality";

export interface SceneWriterOptions {
	prompt: string;
	template: VideoTemplate;
	sceneBriefs?: StoryboardSceneBrief[];
	language: ProjectLanguage;
	tone: VideoTone;
	audioMode?: VideoAudioMode;
	visualStyle: VideoVisualStyle;
	subtitleEnabled?: boolean;
	briefAnalysis?: ProjectBriefAnalysis | null;
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	traceGroupId: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	creativePlan: ResolvedCreativeDirectionPlan;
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
		language,
		tone,
		audioMode,
		subtitleEnabled = true,
		sceneBriefs,
		visualStyle,
		briefAnalysis = null,
		casting = [],
		continuity = null,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		traceGroupId,
		onTextGenerationLog,
		creativePlan,
	} = options;

	const { directorScenePlan, plannedScenes, style, continuityPack, normalizedVisualStyle } =
		creativePlan;

	const sceneBlueprints: SceneBlueprint[] = directorScenePlan.map((scene, index) => {
		const s = scene as typeof scene & {
			narration?: string;
			motionBeat?: string;
			locationAnchor?: string;
		};
		const storyPhase: StoryPhase =
			(scene as { storyPhase?: StoryPhase }).storyPhase ??
			inferStoryPhase(scene.intent, scene.narrativeRole, scene.order, directorScenePlan.length);
		return {
			id: `scene-${traceGroupId}-${index + 1}`,
			order: scene.order,
			storyboardSceneId: sceneBriefs?.[index]?.id ?? null,
			characterIds: sceneBriefs?.[index]?.characterIds ?? [],
			hasExplicitCharacterIds: Boolean(sceneBriefs?.[index]?.characterIds?.length),
			narration: s.narration?.trim() || "",
			sceneKeyword: normalizeCompactPromptField(scene.storyboardBrief) ?? scene.goal,
			visualSubject: normalizeCompactPromptField(scene.storyboardBrief?.split(".")[0]?.trim()),
			discoveryPoint: normalizeCompactPromptField(scene.reveal),
			motionBeat: normalizeCompactPromptField(s.motionBeat) ?? null,
			locationAnchor: normalizeCompactPromptField(s.locationAnchor) ?? null,
			transitionType: normalizeTransitionType(undefined, scene.intent),
			sceneSignals: scene.narrativeRole
				? { narrativeRole: normalizeCompactPromptField(scene.narrativeRole) ?? scene.narrativeRole }
				: null,
			goal: scene.goal,
			intent: scene.intent,
			energy: scene.energy,
			ambience: scene.ambience,
			shotIntent: normalizeCompactPromptField(scene.goal),
			startingFrame: normalizeCompactPromptField(scene.userBeat || scene.storyboardBrief),
			turningPoint: normalizeCompactPromptField(scene.reveal),
			endingFrame: normalizeCompactPromptField(scene.visualBeat),
			cameraFeel: normalizeCompactPromptField(scene.energy),
			dramaticFocus: normalizeCompactPromptField(scene.ambience),
			imagePrompt: null,
			videoPrompt: null,
			imagePromptReady: false,
			forbidden: scene.forbidden,
			storyboardBrief: scene.storyboardBrief || undefined,
			duration: scene.duration,
			storyPhase,
			sceneContinuityContext: buildSceneContinuityContext(plannedScenes, index),
			useFallbackForQuality: false,
		};
	});

	const mediaResults = await generateSceneMediaPrompts({
		sceneBlueprints,
		sourcePrompt: prompt,
		visualStyle,
		template,
		language,
		tone,
		audioMode,
		subtitleEnabled,
		casting,
		continuity,
		briefAnalysis,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		traceGroupId,
		onLog: onTextGenerationLog,
	});

	if (!mediaResults) {
		return { userError: "Media prompt generation returned no results" };
	}

	const finalBlueprints = sceneBlueprints.map((bp) => {
		const media = mediaResults.get(bp.order);
		if (!media) return bp;
		return {
			...bp,
			narration: media.narration?.trim() || bp.narration,
			imagePrompt: normalizeMediaPrompt(media.imagePrompt) ?? bp.imagePrompt,
			imagePromptReady: Boolean(media.imagePrompt),
			videoPrompt: normalizeMediaPrompt(media.videoPrompt) ?? bp.videoPrompt,
			...(media.characterIds?.length
				? { characterIds: media.characterIds, hasExplicitCharacterIds: true }
				: {}),
		};
	});

	const highRiskScenes = findHighRiskSceneBlueprints(finalBlueprints);
	let safeBlueprints = finalBlueprints;
	if (highRiskScenes.length) {
		const safeRewrites = await rewriteHighRiskScenePrompts(highRiskScenes, {
			provider,
			traceGroupId,
			openaiApiKey,
			falApiKey,
			anthropicApiKey,
			onLog: onTextGenerationLog,
		});
		if (safeRewrites.size > 0) {
			safeBlueprints = finalBlueprints.map((scene) => {
				const rewrite = safeRewrites.get(scene.order);
				if (!rewrite) return scene;
				return {
					...scene,
					imagePrompt: normalizeMediaPrompt(rewrite.imagePrompt) ?? scene.imagePrompt,
					videoPrompt: normalizeMediaPrompt(rewrite.videoPrompt) ?? scene.videoPrompt,
				};
			});
		}
	}

	return { result: { sceneBlueprints: safeBlueprints, style, continuityPack, normalizedVisualStyle } };
}
