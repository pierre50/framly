import type {
	ProjectLanguage,
	SceneDurationOption,
	StoryboardSceneBrief,
} from "@framly/shared";
import type { CanonicalVisualStyle, PlannedScene } from "../index";
import { buildSceneContinuityContext, inferStoryPhase } from "../index";
import type {
	ParsedScene,
	SceneBlueprint,
	StoryPhase,
} from "../quality/sceneQuality";
import { hasUsableStructuredScene } from "../quality/sceneQuality";
import {
	normalizeSceneKeyword,
	normalizeSceneNarration,
	violatesTypeQuality,
} from "../quality/validation";
import {
	enforceNarrationCharacterLimit,
	normalizeCharacterId,
	normalizeCompactPromptField,
	normalizeMediaPrompt,
	normalizeSceneSignals,
	normalizeTransitionType,
} from "../utils/helpers";

export interface ParsedDecomposeResponse {
	scenes?: ParsedScene[];
}

type DirectorScenePlan = Array<
	Omit<PlannedScene, "storyPhase"> & {
		storyPhase?: StoryPhase;
		storyboardBrief?: string;
		forbidden: string[];
	}
>;

export function buildSceneBlueprintsFromResponse(params: {
	response: ParsedDecomposeResponse;
	directorScenePlan: DirectorScenePlan;
	plannedScenes: PlannedScene[];
	sceneBriefs?: StoryboardSceneBrief[];
	traceGroupId: string;
	language: ProjectLanguage;
	normalizedVisualStyle: CanonicalVisualStyle;
}): SceneBlueprint[] {
	return params.directorScenePlan.map((plannedScene, index) => {
		const s = params.response.scenes?.[index];
		const sceneContinuityContext = buildSceneContinuityContext(
			params.plannedScenes,
			index,
		);
		const order = typeof s?.order === "number" ? s.order : plannedScene.order;
		const duration: SceneDurationOption = plannedScene.duration;
		const useFallbackForQuality =
			violatesTypeQuality(params.normalizedVisualStyle, s) ||
			!hasUsableStructuredScene(s);
		const parsedNarration = normalizeSceneNarration(s?.narration) ?? "";
		const narration = enforceNarrationCharacterLimit({
			narration: parsedNarration,
			duration,
			language: params.language,
		});
		const selectedSceneKeyword =
			normalizeSceneKeyword(s?.sceneKeyword) ??
			normalizeSceneKeyword(s?.imagePrompt) ??
			normalizeCompactPromptField(plannedScene.goal);
		const briefCharacterIds = params.sceneBriefs?.[index]?.characterIds;
		const llmCharacterIds = s?.characterIds;
		const hasExplicitCharacterIds =
			(briefCharacterIds?.length ?? 0) > 0 || llmCharacterIds !== undefined;

		return {
			id: `scene-${params.traceGroupId}-${index + 1}`,
			order,
			storyboardSceneId: params.sceneBriefs?.[index]?.id ?? null,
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
			motionBeat: normalizeCompactPromptField(s?.motionBeat, plannedScene.intent),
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
						params.directorScenePlan.length,
					);
				return raw;
			})(),
			energy: plannedScene.energy,
			ambience: plannedScene.ambience,
			shotIntent: normalizeCompactPromptField(s?.shotIntent, plannedScene.goal),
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
			forbidden: params.directorScenePlan[index]?.forbidden ?? [],
			storyboardBrief:
				params.directorScenePlan[index]?.storyboardBrief || undefined,
			duration,
			sceneContinuityContext,
			useFallbackForQuality,
		};
	});
}
