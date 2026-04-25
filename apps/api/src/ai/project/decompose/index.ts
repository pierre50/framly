import type { SceneDurationOption, VideoVisualStyle } from "@framly/shared";
import type { StoryPhase } from "./quality";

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
	buildNarrationRepairTemplate,
	buildNarrationStyleRules,
	buildScene1HookRule,
	buildTitleRules,
	GLOBAL_NARRATION_RULES,
	INTENT_NARRATION_EXAMPLES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION,
	SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION,
} from "./constants";
export { isFakeMode } from "./fakeData";
export { parseJson, tryParseJson } from "./helpers";
export { buildNarrativeRoleInstruction } from "./narrativeRoles";
export {
	buildCharacterInstruction,
	buildPromptContinuityPack,
	buildSceneContinuityContext,
	getNarrativeRoleDurationGuidance,
	getPlanningBiasInstruction,
	inferStoryPhase,
	resolveScenePlan,
	usesNarrativeArc,
} from "./planning";
