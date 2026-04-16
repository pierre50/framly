type SceneCameraContext = {
	transitionType?: string | null;
};

const VIDEO_CAMERA_DIRECTION_BY_TRANSITION: Partial<Record<string, string>> = {
	discover: "over-the-shoulder wide shot, subjects facing the discovered scene",
	payoff: "backs to camera, subjects contemplating the final scene ahead",
};

const IMAGE_CAMERA_DIRECTION_BY_TRANSITION: Partial<Record<string, string>> = {
	discover:
		"rear view, over-the-shoulder composition, subjects facing the discovered scene",
	payoff:
		"rear view, backs to camera, subjects contemplating the final scene ahead",
};

const ENVIRONMENTAL_GAZE_PATTERN =
	/\b(star(?:e[sd]?|ing)|gaz(?:e[sd]?|ing)|watch(?:es|ed|ing)?|look(?:s|ed|ing)?)\s+(?:at\s+)?(?:the\s+)?(?:eruption|volcano|fire|flames?|burning\s+city|explosion|destruction|horizon|blaze)/i;

const ALREADY_DIRECTED_PATTERN =
	/\b(over[- ]the[- ]shoulder|from\s+behind|backs?\s+to\s+(?:the\s+)?camera|rear\s+view|reverse\s+angle|looking\s+back)\b/i;

function enrichPromptCameraDirection(
	prompt: string,
	scene: SceneCameraContext,
	directionByTransition: Partial<Record<string, string>>,
	fallbackHint: string,
): string {
	if (!prompt) return prompt;
	if (ALREADY_DIRECTED_PATTERN.test(prompt)) return prompt;

	const transitionHint =
		directionByTransition[scene.transitionType?.toLowerCase() ?? ""] ?? null;

	if (transitionHint) return `${prompt}, ${transitionHint}`;

	if (ENVIRONMENTAL_GAZE_PATTERN.test(prompt)) {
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
