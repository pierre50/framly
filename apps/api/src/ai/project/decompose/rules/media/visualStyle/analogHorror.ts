import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildAnalogHorrorRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Frame the scene like degraded recorded evidence, emergency media, or surveillance-adjacent capture rather than polished horror key art.",
			"Dread should come from the visible anomaly, institutional setting, timing, or impossible evidence already in frame, not from cinematic monster glamour.",
			"Keep the composition readable despite degradation; do not hide the whole premise inside abstract darkness or noise.",
		];
	}

	return [
		"Motion should feel like recorded evidence degrading under stress, not a polished horror trailer. Prefer awkward holds, delayed reactions, subtle reframes, and ominous visible changes.",
		"Escalation comes from the anomaly becoming undeniable in-frame, from broadcast failure, or from spatial wrongness, not from action-movie camera choreography.",
		"Do not add trailer-style cinematic moves, jump-cut montage logic, or flashy VFX language. Keep it as something a viewer could mistake for recovered media.",
	];
}

export function buildAnalogHorrorStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: ANALOG HORROR",
		rules: buildAnalogHorrorRules(mode),
	};
}

