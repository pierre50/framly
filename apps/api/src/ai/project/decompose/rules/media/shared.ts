import type {
	ProjectBriefAnalysis,
	VideoTemplate,
	VideoVisualStyle,
} from "@framly/shared";

export type MediaPromptMode = "image" | "video";

export interface MediaRuleSection {
	title: string;
	rules: string[];
}

export interface MediaRuleParams {
	mode: MediaPromptMode;
	visualStyle: VideoVisualStyle;
	template: VideoTemplate;
	briefAnalysis?: ProjectBriefAnalysis | null;
}

