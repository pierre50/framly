import { normalizeVideoVisualStyle } from "@framly/shared";
import type { MediaPromptMode, MediaRuleParams, MediaRuleSection } from "../shared";

const WHAT_IF_VISUAL_STYLES = new Set([
	"what_if",
	"mashup",
]);

function isWhatIfBrief(params: Pick<MediaRuleParams, "briefAnalysis">): boolean {
	const style = normalizeVideoVisualStyle(params.briefAnalysis?.visualStyle);
	return WHAT_IF_VISUAL_STYLES.has(style);
}

function buildWhatIfRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"The impossible element IS the primary subject — it must be visible and dominant in the frame, not buried in context or shown from a distance.",
			"Scale it to its real-world impact: a glacier in Paris fills 70% of the frame; a WWII tank in ancient Rome dominates the composition with the historical environment as counterpoint.",
			"The surrounding world must read as authentic period/context — hyperreal photorealism for both the impossible thing and the believable environment. The contrast between them is the shot.",
			"HOOK: the impossible artifact or event must be readable at thumbnail size. Never open on establishing context without the impossible element already visible.",
			"PAYOFF: wide tableau showing the full scale of the changed world, or extreme close-up on the surface detail of the impossible object (texture, material, scale indicator).",
			"No symbolic staging — describe it as if literally photographed by a witness on the scene.",
		];
	}

	return [
		"Clause 1: establish the impossible element at full scale — wide hold revealing the full scope of the anachronism, or dramatic push in toward the impossible artifact. Never open on context without the impossible thing already in frame.",
		"Clauses 2–N: each clause must name the specific impossible object AND describe one impossible behavior it performs. Do not describe ambient activity around it — describe what the object does that cannot exist in the real timeline. BAD: 'scholars lean over tables exchanging scrolls' — the scrolls are normal. GOOD: 'a gear-driven calculation engine cycles through outputs faster than any human scribe, routing results through bronze tubes to the far wall'. BAD: 'children play near the aqueduct' — normal scene. GOOD: 'the automated aqueduct's pressure valve self-adjusts as a sensor float drops, water flow splits to three districts without a human hand touching it'.",
		"Reactions from period-accurate bystanders must use period-plausible behavior: recoiling, pointing, fleeing, kneeling, crowds gathering — not modern gestures or expressions.",
		"Do not let the impossible element exit the frame for more than one clause. It is the subject of every scene.",
		"PAYOFF: one decisive wide pull-back that frames the impossible element against the full historical or contextual environment — the scale of the impossible versus the scale of the world.",
	];
}

export function buildWhatIfFormatSection(
	mode: MediaPromptMode,
	params: Pick<MediaRuleParams, "briefAnalysis">,
): MediaRuleSection | null {
	if (!isWhatIfBrief(params)) return null;
	return {
		title: "FORMAT: WHAT-IF SCENARIO",
		rules: buildWhatIfRules(mode),
	};
}
