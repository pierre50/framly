import { randomUUID } from "node:crypto";
import {
	normalizeVideoVisualStyle,
	type DecomposedScene,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectBriefAnalysis,
	type ProjectLanguage,
	type SceneCountOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoCharacter,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	mapStoryboardScenesFromPlan,
	resolveCreativeDirectionPlan,
	type StoryboardPromptOptions,
} from "./decompose/creativeDirection";
import { buildFakeDecomposition, isFakeMode } from "./decompose/fakeData";
import {
	buildFallbackVisualStyleLabel,
	finalizeDecomposedScenes,
	mapFakeScenesToDecomposedScenes,
} from "./decompose/sceneAssembler";
import {
	applyDirectorCritiqueToScenes,
	critiqueDecomposedScenes,
} from "./decompose/directorCritic";
import { resolveScenePlan } from "./decompose";
import { isVlogBrief } from "./decompose/briefAnalysisGuidance";
import { generateSceneBlueprints } from "./decompose/sceneWriter";
import type {
	TextGenerationLogEntry,
	TextGenerationProvider as BaseTextGenerationProvider,
} from "./textGeneration";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

export type TextGenerationProvider = BaseTextGenerationProvider;
export type { TextGenerationLogEntry };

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
	briefAnalysis?: ProjectBriefAnalysis | null;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

export async function generateStoryboardPrompt(
	params: StoryboardPromptOptions,
): Promise<{
	scenes: StoryboardSceneBrief[];
	traceGroupId: string;
	videoTitle: string | null;
	socialHashtags: string[];
}> {
	if (isFakeMode(params.fakeData)) {
		const normalizedVisualStyle = normalizeVideoVisualStyle(params.visualStyle);
		const plannedScenes = resolveScenePlan(
			params.prompt,
			normalizedVisualStyle,
			params.targetDurationSeconds,
			params.sceneCount,
			{ isVlog: isVlogBrief(params.briefAnalysis) },
		);
		const style = buildFallbackVisualStyleLabel(
			params.template,
			params.visualStyle,
		);
		return {
			traceGroupId: params.traceGroupId ?? randomUUID(),
			videoTitle: `Fake - ${params.prompt.slice(0, 48).trim() || "Projet"}`,
			socialHashtags: ["#framly", "#shorts", "#videoia"],
			scenes: buildFakeDecomposition({
				prompt: params.prompt,
				style,
				plannedScenes,
				visualStyle: normalizedVisualStyle,
			}).map((scene, index) => ({
				id: randomUUID(),
				order: scene.order,
				duration: scene.duration,
				brief: scene.narration,
				narrativeRole: plannedScenes[index]?.narrativeRole,
				userBeat: scene.narration,
				visualBeat: scene.imagePrompt,
				reveal: scene.videoPrompt,
			})),
		};
	}
	const plan = await resolveCreativeDirectionPlan(params);
	return {
		traceGroupId: plan.traceGroupId,
		videoTitle: plan.creativeDirection.videoTitle || null,
		socialHashtags: plan.creativeDirection.socialHashtags,
		scenes: mapStoryboardScenesFromPlan(plan),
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
	briefAnalysis = null,
	cast = [],
	continuity = null,
	provider,
	openaiApiKey,
	falApiKey,
	anthropicApiKey,
	fakeData,
	lowQuality = false,
	traceGroupId = randomUUID(),
	onTextGenerationLog,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	if (isFakeMode(fakeData)) {
		const plannedScenes = sceneBriefs?.length
			? sceneBriefs.map((scene) => ({
					order: scene.order,
					duration: scene.duration,
					goal: scene.brief,
					intent: scene.order === sceneBriefs.length ? "payoff" : "build",
					storyPhase: (scene.order === 1 ? "hook" : scene.order === sceneBriefs.length ? "payoff" : "build") as import("./decompose/quality").StoryPhase,
					energy: "medium",
					ambience: "clear",
				}))
				: resolveScenePlan(
					prompt,
					normalizedVisualStyle,
					targetDurationSeconds,
					sceneCount,
					{ isVlog: isVlogBrief(briefAnalysis) },
				);
		const fakeScenes = buildFakeDecomposition({
			prompt,
			style: buildFallbackVisualStyleLabel(template, visualStyle),
			plannedScenes,
			visualStyle: normalizedVisualStyle,
		});
		return {
			scenes: mapFakeScenesToDecomposedScenes({
				fakeScenes,
				plannedScenes,
				language,
			}),
		};
	}

	const creativePlan = sceneBriefs?.length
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
				briefAnalysis,
				provider,
				openaiApiKey,
				falApiKey,
				anthropicApiKey,
				fakeData,
				lowQuality,
				traceGroupId,
				onTextGenerationLog,
			});

	const sceneWriting = await generateSceneBlueprints({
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
		keepSourceAudioWhenAvailable,
		subtitleEnabled,
		ambienceTrackId,
		briefAnalysis,
		cast,
		continuity,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		lowQuality,
		traceGroupId,
		onTextGenerationLog,
		creativePlan,
	});

	if (sceneWriting.userError || !sceneWriting.result) {
		return {
			scenes: [],
			userError: sceneWriting.userError ?? "No response",
		};
	}

	const finalizedScenes = finalizeDecomposedScenes({
		sceneBlueprints: sceneWriting.result.sceneBlueprints,
		sceneBriefs,
		style: sceneWriting.result.style,
		character,
		cast,
		continuity,
		visualStyle,
		normalizedVisualStyle: sceneWriting.result.normalizedVisualStyle,
		language,
		sourcePrompt: prompt,
		continuityTemplate: sceneWriting.result.continuityPack.videoTemplate,
	});
	const critique = critiqueDecomposedScenes({
		scenes: finalizedScenes,
		visualStyle,
		language,
	});

	return {
		scenes: applyDirectorCritiqueToScenes({
			scenes: finalizedScenes,
			critique,
		}),
	};
}
