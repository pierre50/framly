import type {
	ProjectBriefAnalysis,
	VideoTemplate,
} from "@framly/shared";

export type MediaPromptMode = "image" | "video";

export interface MediaRuleSection {
	title: string;
	rules: string[];
}

export interface MediaRuleParams {
	mode: MediaPromptMode;
	template: VideoTemplate;
	briefAnalysis?: ProjectBriefAnalysis | null;
}
