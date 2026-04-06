import type { VideoVisualStyle } from "@framly/shared";
import type { CanonicalVisualStyle } from "./decomposeRules";

interface SceneLike {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

const GENERIC_NARRATION_PATTERNS = [
	/\bvoici l['’]idee cle\b/i,
	/\bcette etape developpe\b/i,
	/\bau final\b/i,
	/\bthe key idea\b/i,
	/\bthis step develops\b/i,
	/\bthe first scene\b/i,
];

export function normalizeSceneNarration(text?: string | null): string | null {
	const cleaned = text
		?.trim()
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1");

	if (!cleaned) return null;
	if (GENERIC_NARRATION_PATTERNS.some((pattern) => pattern.test(cleaned))) {
		return null;
	}

	return cleaned;
}

function isThinImagePrompt(prompt?: string | null): boolean {
	const cleaned = prompt?.trim();
	if (!cleaned) return true;
	return cleaned.split(/\s+/).filter(Boolean).length < 18;
}

export function violatesTypeQuality(
	visualStyle: CanonicalVisualStyle,
	scene: SceneLike | undefined,
): boolean {
	const imagePrompt = scene?.imagePrompt?.toLowerCase() ?? "";
	const narration = scene?.narration?.toLowerCase() ?? "";

	if (!scene) return true;
	if (!normalizeSceneNarration(scene.narration)) return true;
	if (isThinImagePrompt(scene.imagePrompt)) return true;

	switch (visualStyle) {
		case "construction":
			return [
				"liminal",
				"dreamcore",
				"impossible staircase",
				"empty indoor swimming pool",
			].some((token) => imagePrompt.includes(token));
		case "historical":
			return (
				["fantasy", "epic ancient", "mythic"].some((token) =>
					imagePrompt.includes(token),
				) ||
				!/\b(rome|romain|empire|odoacre|augustule|senat|frontiere)\b/i.test(
					`${narration} ${imagePrompt}`,
				)
			);
		case "body":
		case "mental":
		case "pov":
			return !/\b(corps|body|sensation|symptome|vision|souffle|faim|vertige|peur|pression|respiration|fatigue|solitude|hallucination|pulse|heartbeat)\b/i.test(
				`${narration} ${imagePrompt}`,
			);
		default:
			return false;
	}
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
