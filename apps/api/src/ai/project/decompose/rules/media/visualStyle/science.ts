import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildScienceRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Make the frame teachable at a glance: mechanism, experiment, process, or cause-and-effect should be visually legible without needing abstract explanation.",
			"Prefer concrete apparatus, transformation stages, labeled-like clarity through composition, and a dominant readable subject over decorative science mood.",
		];
	}

	return [
		"Each clause should advance a visible process, reaction, demonstration, or mechanical consequence rather than drifting into generic atmosphere.",
		"Preserve clarity of cause and effect. The viewer should understand what physically changes from one clause to the next.",
	];
}

export function buildScienceStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: SCIENCE",
		rules: buildScienceRules(mode),
	};
}

