import { normalizeVideoVisualStyle, type VideoVisualStyle } from "@framly/shared";
import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildAtmosphericRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Keep the mood strong, but anchor it in one clear readable subject or spatial contradiction rather than an unreadable wash of vibe.",
			"Atmosphere should come from concrete environmental facts, textures, framing, and perceptual wrongness already visible in the frame.",
		];
	}

	return [
		"Let the mood unfold through visible perceptual changes, spatial drift, body signals, or environmental contradictions, not through abstract poetic filler.",
		"Even in atmospheric styles, each clause should introduce a concrete new visual change rather than repeating the same mood statement.",
	];
}

export function buildAtmosphericStyleSection(
	visualStyle: VideoVisualStyle,
	mode: MediaPromptMode,
): MediaRuleSection | null {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	if (
		!["dreamcore", "liminal", "weirdcore", "ps2", "mental", "body"].includes(
			normalizedStyle,
		)
	) {
		return null;
	}

	return {
		title: `VISUAL STYLE: ${normalizedStyle.toUpperCase()}`,
		rules: buildAtmosphericRules(mode),
	};
}

