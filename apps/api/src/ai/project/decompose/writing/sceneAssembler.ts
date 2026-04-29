import {
	type DecomposedScene,
	type ProjectBriefAnalysis,
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type StoryboardSceneBrief,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoCharacter,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	finalizeScenePromptPackages,
} from "../../prompts/scenePrompts";
import type { buildFakeDecomposition } from "../dev/fakeData";
import {
	enforceNarrationCharacterLimit,
	normalizeCompactPromptField,
	normalizeTransitionType,
} from "../utils/helpers";
import type { SceneBlueprint } from "../quality/sceneQuality";

export function buildFallbackVisualStyleLabel(
	template: VideoTemplate,
	visualStyle: VideoVisualStyle,
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	const profile = briefAnalysis?.productionProfile;
	const generatedStyle = [
		profile?.formatGrammar,
		...(profile?.cameraGrammar ?? []).slice(0, 2),
	]
		.map((value) => value?.trim())
		.filter(Boolean)
		.join(", ");
	if (generatedStyle) {
		return [VIDEO_TEMPLATE_STYLES[template], generatedStyle]
			.filter(Boolean)
			.join(", ");
	}
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	if (normalizedStyle === "street_interview") {
		return VIDEO_VISUAL_STYLE_STYLES[normalizedStyle];
	}

	return [
		VIDEO_TEMPLATE_STYLES[template],
		VIDEO_VISUAL_STYLE_STYLES[normalizedStyle],
	]
		.filter(Boolean)
		.join(", ");
}

export function mapFakeScenesToDecomposedScenes(params: {
	fakeScenes: ReturnType<typeof buildFakeDecomposition>;
	plannedScenes: Array<{
		goal: string;
		intent: string;
		energy: string;
		ambience: string;
	}>;
	language: ProjectLanguage;
}): DecomposedScene[] {
	return params.fakeScenes.map((scene, index) => ({
		...scene,
		narration: enforceNarrationCharacterLimit({
			narration: scene.narration,
			duration: scene.duration,
			language: params.language,
		}),
		sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
		visualSubject: normalizeCompactPromptField(scene.imagePrompt),
		discoveryPoint: normalizeCompactPromptField(
			params.plannedScenes[index]?.goal,
		),
		motionBeat: normalizeCompactPromptField(scene.videoPrompt),
		locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
		transitionType: normalizeTransitionType(
			null,
			params.plannedScenes[index]?.intent,
		),
	}));
}

export function finalizeDecomposedScenes(params: {
	sceneBlueprints: SceneBlueprint[];
	sceneBriefs?: StoryboardSceneBrief[];
	style: string;
	character: VideoCharacter;
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	visualStyle: VideoVisualStyle;
	normalizedVisualStyle: ReturnType<typeof normalizeVideoVisualStyle>;
	language: ProjectLanguage;
	briefAnalysis?: ProjectBriefAnalysis | null;
	sourcePrompt: string;
	continuityTemplate: string;
}): DecomposedScene[] {
	const promptPackages = finalizeScenePromptPackages(
		params.sceneBlueprints.map((scene) => ({
			order: scene.order,
			storyboardSceneId: scene.storyboardSceneId,
			characterIds: scene.characterIds,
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
			imagePromptReady: scene.imagePromptReady,
			goal: scene.goal,
			intent: scene.intent,
			energy: scene.energy,
			ambience: scene.ambience,
			shotIntent: scene.shotIntent,
			startingFrame: scene.startingFrame,
			turningPoint: scene.turningPoint,
			endingFrame: scene.endingFrame,
			cameraFeel: scene.cameraFeel,
			dramaticFocus: scene.dramaticFocus,
		})),
		{
			style: params.style,
			character: params.character,
			casting: params.casting,
			continuity: params.continuity,
			visualStyle: params.visualStyle,
			language: params.language,
			briefAnalysis: params.briefAnalysis,
			sourcePrompt: params.sourcePrompt,
			continuityTemplate: params.continuityTemplate,
		},
	);

	return params.sceneBlueprints.map((scene, index) => ({
		id: scene.id,
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId ?? null,
		// Respect LLM or brief character choice (including empty = no characters).
		// Only fall back to all casting when neither the LLM nor the brief specified anything.
		characterIds: scene.hasExplicitCharacterIds
			? scene.characterIds
			: params.casting.map((c) => c.id),
		narration: scene.narration,
		sceneKeyword: scene.sceneKeyword,
		visualSubject: scene.visualSubject,
		discoveryPoint: scene.discoveryPoint,
		motionBeat: scene.motionBeat,
		locationAnchor: scene.locationAnchor,
		transitionType: scene.transitionType,
		sceneSignals: scene.sceneSignals,
		imagePrompt: promptPackages[index]?.imagePrompt ?? scene.imagePrompt ?? "",
		videoPrompt: promptPackages[index]?.videoPrompt ?? scene.videoPrompt ?? "",
		duration: scene.duration,
		imagePromptReady: scene.imagePromptReady ?? false,
	}));
}
