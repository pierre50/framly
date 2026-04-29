import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildStreetInterviewRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"The interview itself must be recorded in calm daytime in an ordinary public place. Do not depict the incident as a reenactment.",
			"Interviewee never holds the microphone; hands natural, on a bag strap, relaxed, or out of frame.",
			"Casual stylish clothes, composed expressive face, natural attractiveness, imperfect daylight, realistic skin texture.",
		];
	}

	return [
		"Keep the public-street testimony feeling grounded and ordinary rather than glossy, dramatic, or reenacted.",
		"Never ask for captions, subtitles, text overlays, or burned-in text.",
	];
}

export function buildStreetInterviewStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: STREET INTERVIEW",
		rules: buildStreetInterviewRules(mode),
	};
}
