import type { DecomposedScene, ProjectLanguage } from "@framly/shared";
import { isNarrationTooThin } from "./helpers";
import {
	normalizeSceneKeyword,
	normalizeSceneNarration,
} from "./validation";

export interface ParsedScene {
	order?: number;
	narration?: string;
	sceneKeyword?: string;
	visualSubject?: string;
	discoveryPoint?: string;
	motionBeat?: string;
	locationAnchor?: string;
	transitionType?: string;
	sceneSignals?: Record<string, string | null>;
	shotIntent?: string;
	startingFrame?: string;
	turningPoint?: string;
	endingFrame?: string;
	cameraFeel?: string;
	dramaticFocus?: string;
	imagePrompt?: string;
	videoPrompt?: string;
	duration?: number;
	// LLM-declared character presence: [] = no characters, omitted = not specified
	characterIds?: string[];
}

export interface SceneBlueprint {
	id: string;
	order: number;
	storyboardSceneId: string | null;
	characterIds: string[];
	// true when characterIds was explicitly set by LLM or brief (even if empty)
	hasExplicitCharacterIds: boolean;
	narration: string;
	sceneKeyword: string;
	visualSubject: string | null;
	discoveryPoint: string | null;
	motionBeat: string | null;
	locationAnchor: string | null;
	transitionType: DecomposedScene["transitionType"];
	sceneSignals: Record<string, string | null> | null;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	shotIntent: string | null;
	startingFrame: string | null;
	turningPoint: string | null;
	endingFrame: string | null;
	cameraFeel: string | null;
	dramaticFocus: string | null;
	imagePrompt: string | null;
	videoPrompt: string | null;
	imagePromptReady?: boolean;
	forbidden?: string[];
	storyboardBrief?: string;
	duration: 3 | 5 | 7 | 10;
	sceneContinuityContext: string;
	useFallbackForQuality: boolean;
}

export function hasUsableStructuredScene(
	scene: ParsedScene | undefined,
): boolean {
	if (!scene) return false;

	return Boolean(
		normalizeSceneNarration(scene.narration) &&
			(normalizeSceneKeyword(scene.sceneKeyword) ||
				normalizeSceneKeyword(scene.visualSubject) ||
				normalizeSceneKeyword(scene.discoveryPoint) ||
				normalizeSceneKeyword(scene.motionBeat) ||
				normalizeSceneKeyword(scene.locationAnchor)),
	);
}

export function getWeakSceneReasons(params: {
	scene: SceneBlueprint;
	language: ProjectLanguage;
}): string[] {
	const reasons: string[] = [];
	if (params.scene.useFallbackForQuality) {
		reasons.push(
			"the structured fields were too vague, too generic, or missing concrete scene detail",
		);
	}
	if (
		isNarrationTooThin({
			narration: params.scene.narration,
			duration: params.scene.duration,
			language: params.language,
		})
	) {
		reasons.push(
			"the narration is too short for subtitle display — add at least one concrete visual or tension detail to meet the reading time requirement",
		);
	}
	return reasons;
}

export function findHighRiskSceneBlueprints(blueprints: SceneBlueprint[]): SceneBlueprint[] {
	return blueprints.filter((scene) => scene.sceneSignals?.contentWarning != null);
}

export function findWeakSceneBlueprints(
	blueprints: SceneBlueprint[],
	language: ProjectLanguage,
): SceneBlueprint[] {
	return blueprints.filter(
		(scene) => getWeakSceneReasons({ scene, language }).length > 0,
	);
}
