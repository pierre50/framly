import type { VideoVisualStyle } from "@framly/shared";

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
	duration: 5 | 7 | 10;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
}

export interface ParsedPlanScene {
	order?: number;
	duration?: number;
	goal?: string;
	intent?: string;
	energy?: string;
	ambience?: string;
}

export interface ParsedPlanResponse {
	sceneCount?: number;
	scenes?: ParsedPlanScene[];
}

export {
	AUDIO_MODE_INSTRUCTION,
	CAMERA_ANGLES,
	CHARACTER_DESCRIPTION,
	GLOBAL_NARRATION_RULES,
	LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION,
	SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION,
} from "./decomposeRuleConstants";
export {
	buildCharacterInstruction,
	buildPromptContinuityPack,
	buildSceneContinuityContext,
	getPlanningBiasInstruction,
	resolveScenePlan,
	usesNarrativeArc,
} from "./decomposePlanning";
