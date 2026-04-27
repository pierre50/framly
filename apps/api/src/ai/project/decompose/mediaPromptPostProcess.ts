/**
 * Post-processing validators for LLM-generated image and video prompts.
 *
 * Three passes, applied in this order:
 *   1. removeAbstractPhrases  — pre-token-resolution; strips non-visual language the LLM leaks
 *   2. fixBodyPartDoubling    — post-token-resolution; repairs POV hand grammar after expansion
 *   3. validateClauseCount    — post-resolution; returns warning string when clip will freeze
 */

// ─── 1. Abstract phrase removal ───────────────────────────────────────────────
//
// Each entry: [pattern, replacement].
// Applied BEFORE resolveCharacterTokens() so the raw LLM output is cleaned first.
// Ordered specific-to-general to avoid partial shadowing.

const ABSTRACT_PATTERNS: Array<[RegExp, string]> = [
	// "sense of X" constructions — never drawable
	[/\bsense of isolation and[\w\s,]+?(?=,|$)/gi, ""],
	[/\bsense of depth and[\w\s,]+?(?=,|$)/gi, ""],
	[/\bimmediate sense of \w+/gi, ""],
	[/\bsense of [\w\s]+?(?=,|\.|\b(?:fill|spread|set))/gi, ""],

	// Atmosphere / heavy-with
	[/\batmosphere\s+(?:silent\s+and\s+)?heavy with \w+/gi, ""],
	[/\batmosphere of [\w\s]+?(?=,|$)/gi, ""],

	// Awe / confrontation
	[/\bawe and disbelief(?:\s+at the [\w\s]+?)?(?=,|$)/gi, ""],
	[/\b(?:silent|personal) confrontation with (?:the )?[\w\s]+?(?=,|$)/gi, ""],

	// Oppressive silence
	[/\boppressive silence(?:\s+and\s+[\w\s]+?)?(?=,|$)/gi, ""],
	[/\bsilence reigns\b/gi, ""],
	[/\bsilence returns\b/gi, ""],

	// Tension abstractions
	[/\btension(?:\s+is)?\s+palpable\b/gi, ""],
	[/\btension fills (?:the )?[\w\s]+?(?=,|$)/gi, ""],
	[/\btension in the (?:hands?|air|frame)\b/gi, ""],
	[/\btension mounts\b/gi, ""],

	// Abstract emotional verbs
	[/\bwonder fills(?:\s+[\w\s]+?)?(?=,|$)/gi, ""],
	[/\bdread settles(?:\s+[\w\s]+?)?(?=,|$)/gi, ""],
	[/\benergy is intense\b/gi, ""],
	[/\btotal disorientation\b/gi, ""],
	[/\bparalyzed by \w+\b/gi, ""],
	[/\boverwhelmed by \w+\b/gi, ""],
	[/\bpanic rising\b/gi, ""],
	[/\burgency and desperation fill(?:s)? the frame\b/gi, ""],

	// Weight / pressure abstractions
	[/\bweight of the ocean(?:\s+presses in)?\b/gi, ""],
	[/\bheavy with [\w\s]+?(?=,|$)/gi, ""],
];

/**
 * Strip abstract non-visual phrases from a prompt string.
 * Apply BEFORE resolveCharacterTokens().
 */
export function removeAbstractPhrases(text: string): string {
	let result = text;
	for (const [pattern, replacement] of ABSTRACT_PATTERNS) {
		result = result.replace(pattern, replacement);
	}
	return cleanPunctuation(result);
}

// ─── 2. Body-part doubling fix ────────────────────────────────────────────────
//
// POV character tokens like CHARACTER[plongeur] resolve to "right neoprene-gloved hand".
// The LLM writes "CHARACTER[x] with both hands" which expands to
// "right neoprene-gloved hand with both hands" — physically impossible.
// These patterns are invisible pre-resolution; apply AFTER resolveCharacterTokens().

const BODY_DOUBLING_PATTERNS: Array<[RegExp, string]> = [
	// "X-gloved hand with both hands …"
	[/([\w-]+\s+gloved\s+hand)\s+with\s+both\s+hands/gi, "$1"],
	// "X-gloved hand extends both hands"
	[/([\w-]+\s+gloved\s+hand)\s+extends\s+both\s+hands/gi, "$1 extends forward"],
	// "X-gloved hand keeps hands …"
	[/([\w-]+\s+gloved\s+hand)\s+keeps\s+hands/gi, "$1 keeps still"],
	// "X-gloved hand lowers hand" / "raises hand"
	[/([\w-]+\s+gloved\s+hand)\s+lowers\s+hand\b/gi, "$1 lowers"],
	[/([\w-]+\s+gloved\s+hand)\s+raises\s+hand\b/gi, "$1 raises"],
	// "X-gloved hand hesitates with hand"
	[/([\w-]+\s+gloved\s+hand)\s+hesitates\s+with\s+hand\b/gi, "$1 hesitates"],
	// "X-gloved hand right/left hand"
	[/([\w-]+\s+gloved\s+hand)\s+(?:right|left)\s+hand\b/gi, "$1"],
	// Generic: any "hand … right/left/both hand(s)" sequence
	[/\bhand\s+right\s+hand\b/gi, "hand"],
	[/\bhand\s+left\s+hand\b/gi, "hand"],
	[/\bhand\s+both\s+hands\b/gi, "hand"],
];

/**
 * Fix body-part doubling that appears after POV token expansion.
 * Apply AFTER resolveCharacterTokens().
 */
export function fixBodyPartDoubling(text: string): string {
	let result = text;
	for (const [pattern, replacement] of BODY_DOUBLING_PATTERNS) {
		result = result.replace(pattern, replacement);
	}
	return cleanPunctuation(result);
}

// ─── 3. Clause count validation ───────────────────────────────────────────────

const DURATION_MIN_CLAUSES: Partial<Record<number, number>> = {
	3: 3,
	5: 5,
	7: 7,
	10: 9,
};

/**
 * Returns a warning string if the videoPrompt clause count is below the minimum
 * for the given duration. Returns null when acceptable.
 * Apply AFTER all fixes so the count reflects the final output.
 */
export function validateClauseCount(
	videoPrompt: string,
	duration: number,
): string | null {
	const clauseCount = videoPrompt.split(",").length;
	const minClauses = DURATION_MIN_CLAUSES[duration] ?? 5;
	if (clauseCount < minClauses) {
		return `videoPrompt clause undercount: ${clauseCount}/${minClauses} for ${duration}s — renderer will freeze last frame`;
	}
	return null;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function cleanPunctuation(text: string): string {
	return text
		.replace(/,\s*,+/g, ",") // collapse consecutive commas
		.replace(/^\s*,+\s*/g, "") // remove leading commas
		.replace(/\s*,+\s*$/g, "") // remove trailing commas
		.replace(/\s{2,}/g, " ") // collapse whitespace
		.trim();
}
