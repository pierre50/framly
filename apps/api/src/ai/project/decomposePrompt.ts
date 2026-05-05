import { randomUUID } from "node:crypto";
import {
	type DecomposedScene,
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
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
import { inferStoryPhase, resolveScenePlan, buildPromptContinuityPack } from "./decompose";
import { isVlogBrief } from "./decompose/rules/briefProductionRules";
import {
	mapStoryboardScenesFromPlan,
	resolveCreativeDirectionPlan,
	type ResolvedCreativeDirectionPlan,
	type StoryboardPromptOptions,
} from "./decompose/storyboard/creativeDirection";
import { VIDEO_TEMPLATE_STYLES, VIDEO_VISUAL_STYLE_STYLES } from "@framly/shared";
import { normalizeDirectorScenePlan } from "./decompose/utils/creativeDirection";
import { resolveManualStoryboardPlan } from "./decompose/utils/storyboard";
import { formatCreativeDirectionForPrompt, normalizeCreativeDirectionPayload } from "./decompose/utils/creativeDirection";
import { buildFakeDecomposition, isFakeMode } from "./decompose/dev/fakeData";
import {
	buildFallbackVisualStyleLabel,
	finalizeDecomposedScenes,
	mapFakeScenesToDecomposedScenes,
} from "./decompose/writing/sceneAssembler";
import { generateSceneBlueprints } from "./decompose/writing/sceneWriter";
import { type TextGenerationProvider as BaseTextGenerationProvider, type TextGenerationLogEntry } from "./textGeneration";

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
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	fakeData?: string;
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
	youtubeDescription: string | null;
}> {
	if (isFakeMode(params.fakeData)) {
		const normalizedVisualStyle = normalizeVideoVisualStyle(params.visualStyle);
		const plannedScenes = resolveScenePlan(
			params.prompt,
			normalizedVisualStyle,
			params.targetDurationSeconds,
			params.sceneCount,
			{
				isVlog: isVlogBrief(params.briefAnalysis),
				productionProfile: params.briefAnalysis?.productionProfile ?? null,
			},
		);
		const style = buildFallbackVisualStyleLabel(
			params.template,
			params.visualStyle,
			params.briefAnalysis,
		);
		return {
			traceGroupId: params.traceGroupId ?? randomUUID(),
			videoTitle: `Fake - ${params.prompt.slice(0, 48).trim() || "Projet"}`,
			socialHashtags: ["#framly", "#shorts", "#videoia"],
			youtubeDescription:
				"AI-generated video concept ready to publish on YouTube.",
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
		youtubeDescription: plan.creativeDirection.youtubeDescription || null,
		scenes: mapStoryboardScenesFromPlan(plan),
	};
}

function buildCreativePlanFromSceneBriefs(
	sceneBriefs: StoryboardSceneBrief[],
	params: {
		template: VideoTemplate;
		visualStyle: VideoVisualStyle;
		briefAnalysis?: ProjectBriefAnalysis | null;
		traceGroupId: string;
		normalizedVisualStyle: ReturnType<typeof normalizeVideoVisualStyle>;
	},
): ResolvedCreativeDirectionPlan {
	const { template, briefAnalysis, traceGroupId, normalizedVisualStyle } = params;
	const plannedScenes = resolveManualStoryboardPlan(sceneBriefs) ?? [];
	const directorScenePlan = normalizeDirectorScenePlan(null, plannedScenes, { lockDurations: true });
	const generatedStyle = [
		briefAnalysis?.productionProfile.formatGrammar,
		...(briefAnalysis?.productionProfile.cameraGrammar ?? []).slice(0, 2),
	]
		.map((v) => v?.trim())
		.filter(Boolean)
		.join(", ");
	const style = generatedStyle
		? [VIDEO_TEMPLATE_STYLES[template], generatedStyle].filter(Boolean).join(", ")
		: [VIDEO_TEMPLATE_STYLES[template], VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle]]
				.filter(Boolean)
				.join(", ");
	const continuityPack = buildPromptContinuityPack();
	const creativeDirection = { ...normalizeCreativeDirectionPayload(undefined), scenes: directorScenePlan };
	return {
		traceGroupId,
		style,
		continuityPack,
		plannedScenes,
		directorScenePlan,
		creativeDirection,
		creativeDirectionPrompt: formatCreativeDirectionForPrompt(creativeDirection),
		outputSettingsInstruction: "",
		emotionalVisualInstruction: "",
		normalizedVisualStyle,
		characterInstruction: "",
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
	casting = [],
	continuity = null,
	provider,
	openaiApiKey,
	falApiKey,
	anthropicApiKey,
	fakeData,
	traceGroupId = randomUUID(),
	onTextGenerationLog,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	if (isFakeMode(fakeData)) {
		const plannedScenes = sceneBriefs?.length
			? sceneBriefs.map((scene) => {
					const intent = scene.order === sceneBriefs.length ? "payoff" : "build";
					return {
						order: scene.order,
						duration: scene.duration,
						goal: scene.brief,
						intent,
						storyPhase: inferStoryPhase(intent, null, scene.order, sceneBriefs.length),
						energy: "medium",
						ambience: "clear",
					};
				})
			: resolveScenePlan(
					prompt,
					normalizedVisualStyle,
					targetDurationSeconds,
					sceneCount,
					{
						isVlog: isVlogBrief(briefAnalysis),
						productionProfile: briefAnalysis?.productionProfile ?? null,
					},
				);
		const fakeScenes = buildFakeDecomposition({
			prompt,
			style: buildFallbackVisualStyleLabel(template, visualStyle, briefAnalysis),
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

	const creativePlan: ResolvedCreativeDirectionPlan = sceneBriefs?.length
		? buildCreativePlanFromSceneBriefs(sceneBriefs, { template, visualStyle, briefAnalysis, traceGroupId, normalizedVisualStyle })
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
				traceGroupId,
				onTextGenerationLog,
			});

	const sceneWriting = await generateSceneBlueprints({
		prompt,
		template,
		sceneBriefs,
		language,
		tone,
		audioMode,
		visualStyle,
		subtitleEnabled,
		briefAnalysis,
		casting,
		continuity,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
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
		casting,
		continuity,
		visualStyle,
		normalizedVisualStyle: sceneWriting.result.normalizedVisualStyle,
		language,
		briefAnalysis,
		sourcePrompt: prompt,
		continuityTemplate: sceneWriting.result.continuityPack.videoTemplate,
	});

	return {
		scenes: finalizedScenes,
	};
}
