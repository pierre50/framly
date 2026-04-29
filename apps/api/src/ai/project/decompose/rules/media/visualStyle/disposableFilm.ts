import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildDisposableFilmRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Keep candid closeness, flash logic when relevant, imperfect crop, and lived-in accidental framing over polished editorial symmetry.",
			"Details should feel like a captured memory or messy real-life moment, not a clean commercial recreation of nostalgia.",
		];
	}

	return [
		"Keep the motion intimate, candid, and imperfect, like a lived moment being caught quickly rather than staged for cinema.",
		"Prefer short handheld hesitations, proximity shifts, flash-afterglow logic, and awkward reframing over smooth polished movement.",
		"Do not let nostalgia become abstract mood alone; each clause should still advance a visible human moment or concrete environmental detail.",
	];
}

export function buildDisposableFilmStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: DISPOSABLE FILM",
		rules: buildDisposableFilmRules(mode),
	};
}

