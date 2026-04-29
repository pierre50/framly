import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildAbsurdRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Open on one instantly readable impossible premise, not on random weird clutter. The absurdity should be legible in under half a second.",
			"Keep the contradiction concrete and specific: one impossible subject, behavior, or world collision should dominate the frame.",
		];
	}

	return [
		"Escalation should come from one coherent absurd premise getting stranger in a readable chain, not from unrelated random nonsense each second.",
		"Keep the impossible thing visually trackable from clause to clause so the clip feels like one absurd event, not disconnected meme fragments.",
	];
}

export function buildAbsurdStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: ABSURD",
		rules: buildAbsurdRules(mode),
	};
}

