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
}

export interface SceneBlueprint {
	id: string;
	order: number;
	storyboardSceneId: string | null;
	characterIds: string[];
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
	duration: 5 | 7 | 10;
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

export function hasStrongStructuredCoverage(scene: SceneBlueprint): boolean {
	const coreFields = [
		scene.sceneKeyword,
		scene.visualSubject,
		scene.discoveryPoint,
		scene.motionBeat,
		scene.locationAnchor,
	];
	const cinematicFields = [
		scene.shotIntent,
		scene.startingFrame,
		scene.turningPoint,
		scene.endingFrame,
		scene.cameraFeel,
		scene.dramaticFocus,
	];
	const coreCount = coreFields.filter(Boolean).length;
	const cinematicCount = cinematicFields.filter(Boolean).length;
	const hasMediaPrompts = Boolean(scene.imagePrompt && scene.videoPrompt);
	return coreCount >= 4 && cinematicCount >= 4 && hasMediaPrompts;
}

export function getWeakSceneReasons(params: {
	scene: SceneBlueprint;
	language: ProjectLanguage;
}): string[] {
	const reasons: string[] = [];
	const strongStructuredCoverage = hasStrongStructuredCoverage(params.scene);
	if (params.scene.useFallbackForQuality) {
		reasons.push(
			"the structured fields were too vague, too generic, or missing concrete scene detail",
		);
	}
	if (
		!strongStructuredCoverage &&
		isNarrationTooThin({
			narration: params.scene.narration,
			duration: params.scene.duration,
			language: params.language,
		})
	) {
		reasons.push(
			"the narration was too thin and the scene scaffold was not strong enough",
		);
	}
	return reasons;
}

export function findWeakSceneBlueprints(
	blueprints: SceneBlueprint[],
	language: ProjectLanguage,
): SceneBlueprint[] {
	return blueprints.filter(
		(scene) => getWeakSceneReasons({ scene, language }).length > 0,
	);
}
