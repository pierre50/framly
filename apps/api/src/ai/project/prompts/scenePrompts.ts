import type {
	ProjectBriefAnalysis,
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLanguage,
} from "@framly/shared";
import {
	cleanPrompt,
	type ScenePromptBlueprint,
	type ScenePromptPackage,
} from "./scenePromptUtils";

export type {
	ScenePromptBlueprint,
	ScenePromptInput,
	ScenePromptPackage,
} from "./scenePromptUtils";

export function finalizeScenePromptPackages(
	scenes: ScenePromptBlueprint[],
	options?: {
		casting?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		continuityTemplate?: string | null;
		language?: ProjectLanguage;
		briefAnalysis?: ProjectBriefAnalysis | null;
		[key: string]: unknown;
	},
): ScenePromptPackage[] {
	return scenes.map((scene, index) => {
		const imagePrompt = cleanPrompt(scene.imagePrompt) ?? "";
		const videoPrompt = cleanPrompt(scene.videoPrompt) ?? "";

		return {
			imagePrompt,
			videoPrompt,
		};
	});
}
