import { randomUUID } from "node:crypto";
import {
	normalizeVideoVisualStyle,
	type DecomposedScene,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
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
}> {
	const plan = await resolveCreativeDirectionPlan(params);
	return {
		traceGroupId: plan.traceGroupId,
		videoTitle: plan.creativeDirection.videoTitle || null,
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
				provider,
				openaiApiKey,
				falApiKey,
				anthropicApiKey,
				lowQuality,
				traceGroupId,
				onTextGenerationLog,
			});

	const fallbackStyle =
		creativePlan?.style ?? buildFallbackVisualStyleLabel(template, visualStyle);
	const plannedScenes = creativePlan?.plannedScenes ?? [];
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);

	if (isFakeMode(fakeData)) {
		const fakeScenes = buildFakeDecomposition({
			prompt,
			style: fallbackStyle,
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

	return {
		scenes: finalizeDecomposedScenes({
			sceneBlueprints: sceneWriting.result.sceneBlueprints,
			sceneBriefs,
			style: sceneWriting.result.style,
			character,
			cast,
			continuity,
			visualStyle,
			normalizedVisualStyle: sceneWriting.result.normalizedVisualStyle,
			sourcePrompt: prompt,
			continuityTemplate: sceneWriting.result.continuityPack.videoTemplate,
		}),
	};
}
