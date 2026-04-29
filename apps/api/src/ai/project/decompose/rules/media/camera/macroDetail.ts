import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildMacroDetailRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Frame one precise material detail, surface, tool contact, or transformation at close range so the viewer immediately reads what physical process matters.",
			"Keep the composition tight and specific. Do not pull back to a full-room tableau, presenter shot, or scenic overview unless the beat explicitly exits macro mode.",
			"Depth of field, blur, glare, or texture should improve readability of the key detail, not obscure it behind beauty-shot abstraction.",
		];
	}

	return [
		"Keep the camera attached to one close observable process: pressure, scraping, cutting, bubbling, assembling, cracking, coating, or another visible micro-change.",
		"Each clause should reveal a new physical change in the same detail zone rather than escaping into wide coverage or generic cinematic movement.",
		"Do not drift into presenter coverage, establishing shots, or emotional reaction shots when the brief asks for macro-detail observation.",
	];
}

export function buildMacroDetailCameraSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "CAMERA: MACRO DETAIL",
		rules: buildMacroDetailRules(mode),
	};
}

export function buildMacroDetailSceneHints(
	mode: MediaPromptMode,
): string[] {
	if (mode === "image") {
		return [
			"Image camera: extreme close-up or tight macro crop on the decisive material detail, tool contact, or texture change that carries the scene",
		];
	}

	return [
		"Video camera: tight macro hold anchored on one detail zone, with each clause showing a new visible micro-change in that same area",
	];
}
