import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildRawHandheldCameraRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Frame as if captured with a handheld phone by someone in the scene — a real person holding their phone and pointing it at whatever is happening. The perspective is that of a witness, not a cinematographer.",
			"Slight organic imperfection is expected: subtle off-level horizon, natural crop, no artificial polish or symmetry. The image should feel caught, not composed.",
			"Do not show the phone as a prop in someone's hand. Do not show the camera holder. There are no visible arms, no rig, no crew — just the footage itself.",
			"No gimbal-smooth framing, no cinematic push-in, no drone angle. Avoid the feel of a production camera or tripod.",
		];
	}

	return [
		"Camera motion must feel like a real person holding a phone: subtle micro-tremor throughout, slight drift when tracking, natural repositioning micro-corrections. Never smooth or locked-off.",
		"Movement follows the subject organically — a slight lag when panning, a gentle re-centering after a quick look. It reads as someone genuinely watching, not operating a camera.",
		"Avoid cinematic camera vocabulary: no dolly push, no rack focus pull, no orbit, no crane rise, no gimbal glide. The motion vocabulary is human and casual.",
		"The phone holder is never described or seen. All motion clauses must stay grounded in what the footage itself shows, not the person holding it.",
	];
}

export function buildRawHandheldCameraSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "CAMERA: RAW HANDHELD PHONE",
		rules: buildRawHandheldCameraRules(mode),
	};
}

export function buildRawHandheldSceneHints(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Image camera: raw handheld phone perspective — caught in the moment, slight organic imperfection, no cinematic polish, no visible phone or holder",
		];
	}

	return [
		"Video camera: human-held phone motion — subtle micro-tremor, natural drift when tracking, organic repositioning; no smooth dolly, gimbal, or cinematic camera move",
	];
}
