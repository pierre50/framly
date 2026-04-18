type SceneCameraContext = {
	transitionType?: string | null;
};

const VIDEO_CAMERA_DIRECTION_BY_TRANSITION: Partial<Record<string, string>> = {
	approach:
		"slow push forward toward the establishing element, camera closing in with intention",
	enter:
		"forward-moving shot crossing into the space, camera passes the threshold from outside",
	observe:
		"steady observational hold with a subtle rack focus or gentle zoom revealing the key detail",
	discover: "over-the-shoulder wide shot, subjects facing the discovered scene",
	escalate:
		"tightening push in, frame compresses toward the point of tension",
	reveal:
		"slow lateral or pull-back reveal, the key element slides into frame from out of sight",
	payoff: "backs to camera, subjects contemplating the final scene ahead",
};

const IMAGE_CAMERA_DIRECTION_BY_TRANSITION: Partial<Record<string, string>> = {
	approach:
		"frontal composition closing in, camera angle compressing toward the focal element",
	enter:
		"threshold composition, camera positioned just inside the space at the crossing point",
	observe:
		"neutral observational angle, slight depth of field separating subject from background",
	discover:
		"rear view, over-the-shoulder composition, subjects facing the discovered scene",
	escalate:
		"low angle or compressed telephoto, tension rising through spatial tightening",
	reveal:
		"partial occlusion or frame-edge crop revealing the key element entering the shot",
	payoff:
		"rear view, backs to camera, subjects contemplating the final scene ahead",
};

const ENVIRONMENTAL_GAZE_PATTERN =
	/\b(star(?:e[sd]?|ing)|gaz(?:e[sd]?|ing)|watch(?:es|ed|ing)?|look(?:s|ed|ing)?)\s+(?:at\s+)?(?:the\s+)?(?:eruption|volcano|fire|flames?|burning\s+city|explosion|destruction|horizon|blaze)/i;

function enrichPromptCameraDirection(
	prompt: string,
	scene: SceneCameraContext,
	directionByTransition: Partial<Record<string, string>>,
	fallbackHint: string,
): string {
	if (!prompt) return prompt;

	const transitionHint =
		directionByTransition[scene.transitionType?.toLowerCase() ?? ""] ?? null;

	if (transitionHint) {
		// Check first ~25 chars of the hint to avoid duplicating on re-processing
		const hintPrefix = transitionHint.toLowerCase().slice(0, 25);
		if (prompt.toLowerCase().includes(hintPrefix)) return prompt;
		return `${prompt}, ${transitionHint}`;
	}

	if (ENVIRONMENTAL_GAZE_PATTERN.test(prompt)) {
		const fallbackPrefix = fallbackHint.toLowerCase().slice(0, 25);
		if (prompt.toLowerCase().includes(fallbackPrefix)) return prompt;
		return `${prompt}, ${fallbackHint}`;
	}

	return prompt;
}

export function enrichVideoPromptCameraDirection(
	prompt: string,
	scene: SceneCameraContext,
): string {
	return enrichPromptCameraDirection(
		prompt,
		scene,
		VIDEO_CAMERA_DIRECTION_BY_TRANSITION,
		"over-the-shoulder wide shot, subjects facing away from camera",
	);
}

export function enrichImagePromptCameraDirection(
	prompt: string,
	scene: SceneCameraContext,
): string {
	return enrichPromptCameraDirection(
		prompt,
		scene,
		IMAGE_CAMERA_DIRECTION_BY_TRANSITION,
		"rear view, subjects facing away from camera",
	);
}
