import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildHistoricalRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Treat the frame as historically grounded lived reality, not fantasy cosplay or prestige-poster illustration.",
			"Prioritize period-accurate material culture, working surfaces, crowd behavior, architecture, and tools over generic 'old-timey' mood.",
			"If modern POV grammar is present through a vlog or discovered-device premise, keep the surrounding historical world non-modern and socially believable.",
		];
	}

	return [
		"Movement should feel physically grounded in a real historical environment: crowd flow, manual labor, animal movement, ritual gestures, weather, or practical obstacles.",
		"Do not insert modern acting beats, social-media timing, or contemporary body language unless the premise explicitly depends on that contrast.",
		"When people respond, keep their speech and gestures plausible for the era and setting rather than defaulting to modern casual dialogue.",
	];
}

export function buildHistoricalStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: HISTORICAL",
		rules: buildHistoricalRules(mode),
	};
}

