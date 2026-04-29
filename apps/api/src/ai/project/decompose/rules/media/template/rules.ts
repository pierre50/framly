import type { MediaPromptMode, MediaRuleSection } from "../shared";
import type { VideoTemplate } from "@framly/shared";

function buildTemplateRules(
	template: VideoTemplate,
	mode: MediaPromptMode,
): string[] {
	switch (template) {
		case "educatif":
			return mode === "image"
				? [
						"Favor clarity, hierarchy, and teachable readability. The viewer should grasp the key subject or mechanism instantly.",
						"Do not let atmosphere or spectacle obscure the explanatory core of the frame.",
					]
				: [
						"Keep motion legible and instructional: each clause should reveal, compare, demonstrate, or clarify something visible.",
						"Do not waste runtime on ornamental movement when a clearer explanatory beat is available.",
					];
		case "anime":
			return mode === "image"
				? [
						"Use crisp anime readability: strong silhouette, clear focal action/state, and intentional graphic contrast.",
					]
				: [
						"Movement can be more graphic and expressive, but each clause still needs a distinct physical beat rather than generic hype language.",
					];
		default:
			return [];
	}
}

export function buildTemplateRuleSection(
	template: VideoTemplate,
	mode: MediaPromptMode,
): MediaRuleSection | null {
	const rules = buildTemplateRules(template, mode);
	if (!rules.length) return null;
	return {
		title: `TEMPLATE: ${template.toUpperCase()}`,
		rules,
	};
}

