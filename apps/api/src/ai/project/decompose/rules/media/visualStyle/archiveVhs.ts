import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildArchiveVhsRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Treat the frame as recovered document footage, training tape, local news, or amateur archive evidence with dated framing discipline.",
			"Keep the subject legible as a piece of evidence or record, not as a modern cinematic reenactment or stylized poster.",
			"Degradation supports the archive mood but must not erase the informational content of the frame.",
		];
	}

	return [
		"Motion should obey the logic of dated recorded media: tripod pan, hesitant operator follow, institutional demonstration, or camcorder evidence.",
		"The camera is not omniscient. It should discover, lag behind, or imperfectly track what matters like a real archival recording would.",
		"Avoid slick modern pacing, drone language, perfume-ad movement, or glossy cinematic suspense coverage.",
	];
}

export function buildArchiveVhsStyleSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "VISUAL STYLE: ARCHIVE VHS",
		rules: buildArchiveVhsRules(mode),
	};
}

