import type { SceneDurationOption, VideoVisualStyle } from "@framly/shared";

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
}

export {
	AUDIO_MODE_INSTRUCTION,
	buildContinuityRule,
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
	getNarrativeRoleDurationGuidance,
	buildSceneContinuityContext,
	getPlanningBiasInstruction,
	resolveScenePlan,
	usesNarrativeArc,
} from "./planning";
