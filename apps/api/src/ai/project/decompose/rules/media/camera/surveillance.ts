import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildSurveillanceRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Treat the frame as passive security or institutional capture: fixed angle, plausible wall/ceiling/corner placement, and subject readability that feels incidental rather than heroically composed.",
			"The camera does not seek drama. Let the event happen inside an already-positioned frame instead of arranging a polished cinematic point of view.",
			"Distance, obstruction, timestamp-era framing, or dead space may support realism, but the core anomaly or action must remain legible.",
		];
	}

	return [
		"Keep surveillance logic passive from clause to clause: the camera stays fixed or nearly fixed while subjects enter, cross, pause, or act inside the coverage area.",
		"Escalation should come from what the frame happens to capture, not from operator-style pursuit, intelligent reframing, or dramatic lens choreography.",
		"Do not introduce dolly, orbit, handheld chase, emotional close portrait, or omniscient horror coverage unless the beat explicitly leaves surveillance mode.",
	];
}

export function buildSurveillanceCameraSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "CAMERA: SURVEILLANCE",
		rules: buildSurveillanceRules(mode),
	};
}

export function buildSurveillanceSceneHints(
	mode: MediaPromptMode,
): string[] {
	if (mode === "image") {
		return [
			"Image camera: fixed surveillance placement from a plausible high corner, wall mount, doorway, or institutional ceiling angle, with action captured inside an already-existing frame",
		];
	}

	return [
		"Video camera: fixed surveillance hold, no operator pursuit, no expressive push-in, only subjects moving through or disturbing the coverage area",
	];
}
