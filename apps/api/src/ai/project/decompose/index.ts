import type { VideoVisualStyle } from "@framly/shared";
import type { StoryPhase } from "./quality/sceneQuality";

export type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export type { StoryPhase };
export type { PlannedScene, PromptContinuityPack } from "./planning/scenePlan";

export {
	AUDIO_MODE_INSTRUCTION,
	buildCtaNarrationRule,
	buildContinuityRule,
	buildScene1HookRule,
	buildStyleSpecificNarrationRules,
	buildTitleRules,
	GLOBAL_NARRATION_RULES,
	INTENT_NARRATION_EXAMPLES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	SCENE_CONTINUITY_RULES,
} from "./rules/scriptRules";
export { isFakeMode } from "./dev/fakeData";
export { parseJson, tryParseJson } from "./utils/json";
export { buildNarrativeRoleInstruction, getStylePacingInstruction } from "./planning/narrativeRoles";
export {
	buildCharacterInstruction,
	buildPromptContinuityPack,
	buildSceneContinuityContext,
	getNarrativeRoleDurationGuidance,
	inferStoryPhase,
	rebalanceDurations,
	resolveScenePlan,
} from "./planning/scenePlan";
export { buildFormatCreativeRules } from "./rules/storyboardFormatRules";
