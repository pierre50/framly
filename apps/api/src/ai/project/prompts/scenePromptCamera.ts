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
	reveal: "slow lateral or pull-back reveal",
	payoff: "backs to camera, hold steady on the final beat",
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
	payoff: "rear view, backs to camera",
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

	const cleanedPrompt = prompt.replace(/[.!?]+\s*$/, "");

	if (transitionHint) {
		// Use first clause of the hint (before any comma) to catch partial overlaps like "rear view" already present
		const hintPrefix = (transitionHint.split(",")[0] ?? transitionHint).toLowerCase().trim();
		if (prompt.toLowerCase().includes(hintPrefix)) return prompt;
		return `${cleanedPrompt}, ${transitionHint}`;
	}

	if (ENVIRONMENTAL_GAZE_PATTERN.test(prompt)) {
		const fallbackPrefix = (fallbackHint.split(",")[0] ?? fallbackHint).toLowerCase().trim();
		if (prompt.toLowerCase().includes(fallbackPrefix)) return prompt;
		return `${cleanedPrompt}, ${fallbackHint}`;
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
