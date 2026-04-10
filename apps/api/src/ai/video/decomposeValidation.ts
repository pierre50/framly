import type { VideoVisualStyle } from "@framly/shared";
import type { CanonicalVisualStyle } from "./decomposeRules";

interface SceneLike {
	narration?: string | null;
	sceneKeyword?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

export function normalizeSceneNarration(text?: string | null): string | null {
	const cleaned = text
		?.trim()
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1");

	return cleaned || null;
}

export function normalizeSceneKeyword(text?: string | null): string | null {
	const cleaned = text
		?.trim()
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1");

	if (!cleaned) return null;

	const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
	if (wordCount > 16) return null;

	return cleaned;
}

export function violatesTypeQuality(
	_visualStyle: CanonicalVisualStyle,
	scene: SceneLike | undefined,
): boolean {
	if (!scene) return true;

	const hasAnyCreativeSignal = Boolean(
		normalizeSceneNarration(scene.narration) ||
			normalizeSceneKeyword(scene.sceneKeyword) ||
			scene.imagePrompt?.trim() ||
			scene.videoPrompt?.trim(),
	);

	return !hasAnyCreativeSignal;
}

export function normalizeCanonicalVisualStyle(
	visualStyle: VideoVisualStyle,
): CanonicalVisualStyle {
	switch (visualStyle) {
		case "readable":
		case "cinematic":
		case "dream":
		case "surreal":
			return "none";
		default:
			return visualStyle;
	}
}
