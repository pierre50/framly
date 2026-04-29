import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildEditorialRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Preserve editorial intentionality through pose, styling hierarchy, and sculpted light, but keep the frame grounded enough to remain generatable and scene-specific.",
			"Avoid generic luxury mood boards; the image still needs a concrete subject, action/state, and environment tied to the brief.",
		];
	}

	return [
		"Motion should feel controlled and intentional, with pose changes, gaze shifts, fabric movement, or blocking that supports an editorial image-making logic rather than raw chaotic coverage.",
		"Do not let premium styling erase the story beat. Each clause must still move the scene forward visibly.",
	];
}

export function buildEditorialStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: EDITORIAL",
		rules: buildEditorialRules(mode),
	};
}

