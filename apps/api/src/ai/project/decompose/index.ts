import type { SceneDurationOption, VideoVisualStyle } from "@framly/shared";
import type { StoryPhase } from "./quality/sceneQuality";

export type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export interface PromptContinuityPack {
	continuityFocus: string;
	requiredElements: string[];
	forbiddenElements: string[];
	imageTemplate: string;
	videoTemplate: string;
}

export interface PlannedScene {
	order: number;
	duration: SceneDurationOption;
	narrativeRole?: string;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	storyPhase: StoryPhase;
}

export type { StoryPhase };

export {
	AUDIO_MODE_INSTRUCTION,
	buildCtaNarrationRule,
	buildContinuityRule,
	buildScene1HookRule,
	buildTitleRules,
	GLOBAL_NARRATION_RULES,
	INTENT_NARRATION_EXAMPLES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	SCENE_CONTINUITY_RULES,
} from "./rules/scriptRules";
export { isFakeMode } from "./dev/fakeData";
export { parseJson, tryParseJson } from "./utils/helpers";
export { buildNarrativeRoleInstruction } from "./planning/narrativeRoles";
export {
	buildCharacterInstruction,
	buildPromptContinuityPack,
	buildSceneContinuityContext,
	getNarrativeRoleDurationGuidance,
	inferStoryPhase,
	resolveScenePlan,
} from "./planning/scenePlan";
