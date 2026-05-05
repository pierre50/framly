import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildSharedCharacterTokenRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"NEVER place any numeric quantifier immediately before CHARACTER[id] — it prefixes the full description and breaks parsing.",
			'BAD: "Two CHARACTER[geek] stand side by side" -> GOOD: "CHARACTER[geek] and another CHARACTER[geek] face each other"',
			"NEVER place an adjective or participle directly before CHARACTER[id].",
			'BAD: "fallen CHARACTER[geek]" -> GOOD: "CHARACTER[geek], fallen, face down"',
			'NEVER write "keep CHARACTER[id] in frame" — expands to noise.',
			"Place CHARACTER[id] as the grammatical subject or object, never as a modified noun head.",
			'When multiple characters appear, anchor each one spatially: "CHARACTER[a] in the foreground facing CHARACTER[b] at the far end".',
		];
	}

	return [
		"Every CHARACTER[id] token must be followed immediately by a verb or active participle — NEVER by a comma.",
		'BAD: "CHARACTER[geek], hands raised, facing forward" -> GOOD: "CHARACTER[geek] raises both hands, faces forward"',
		'NEVER write "keep CHARACTER[id] in frame" — not an action, expands to noise.',
		"Do NOT write species or costume details — use CHARACTER[id] and let the backend inject the description.",
		"Once CHARACTER[id] establishes the subject, do not manually restate that same identity in later clauses of the prompt.",
	];
}

function buildPovOnlyCharacterRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			'When a character\'s render label starts with "POV", only their hand and gear are visible — no full body, no face.',
			"Anchor the ENVIRONMENT first, then the hand as a foreground element using CHARACTER[id] + verb.",
			'GOOD: "vast underwater seabed, stone statues looming in blue haze, CHARACTER[plongeur] extends toward the nearest carving, flashlight beam sweeping across eroded stone"',
			'BAD: "CHARACTER[plongeur] stands before the statues, looking up" because POV only shows a hand.',
			'NEVER write character appearance — use CHARACTER[id] only. NEVER add "diver", "swimmer", "person", or "figure".',
			'POV FRAME BOUNDARY — mask, diving mask, helmet, goggles, visor, and any head-worn gear are NEVER visible. Translate "fog on mask" to "slight mist diffusing through the water ahead" and "torch on helmet" to "torch beam cutting from the viewer\'s vantage point".',
			'For two-hand scenes, describe the spatial result directly such as "both hands pressed against opposite walls" — do not use CHARACTER[id] for both hands.',
		];
	}

	return [
		'When a character\'s render label starts with "POV", the camera IS the character — only their hand and gear are visible.',
		"Describe what moves through the frame, with CHARACTER[id] as the hand performing an action.",
		'GOOD: "first-person glide over the seafloor, CHARACTER[plongeur] sweeps the flashlight left revealing a cavern entrance, bubbles drift upward past the lens"',
		'BAD: "CHARACTER[plongeur] swims toward the cave and enters" because that treats a hand as a full swimmer.',
		'NEVER write character appearance — use CHARACTER[id] only. NEVER add "diver", "swimmer", "person", or "figure".',
		'CHARACTER[id] and its expanded description DO NOT count as clauses. "CHARACTER[plongeur] reaches" is ONE clause — the verb is the clause.',
		"Use CHARACTER[id] ONLY for hand-specific actions: reach, grip, touch, push, brush, extend, trace, grab, hold, release, raise, lower, press, pull. For body-level events the hand cannot perform, describe the environment or camera instead.",
		'BAD: "CHARACTER[pov-diver] breathes shallowly" -> GOOD: "breath quickens, slight mist diffuses through the water ahead"',
		'BAD: "CHARACTER[pov-diver] ducks as debris falls" -> GOOD: "the frame drops sharply as a rock crashes past the lens"',
		'BAD: "CHARACTER[pov-diver] descends through water" -> GOOD: "descent accelerates, light fades above the lens"',
		'POV FRAME BOUNDARY — mask, diving mask, helmet, goggles, visor, and any head-worn gear are NEVER visible. Translate "fog on mask" to "slight mist diffusing through the water ahead" and "torch on helmet" to "torch beam cutting from the viewer\'s vantage point".',
		"POV TOKEN SEMANTICS — CHARACTER[id] IS the hand itself. Read the expanded noun phrase mentally before finalizing the clause so you never duplicate body parts or assign impossible whole-body actions to the hand.",
		"TWO-HAND POV SCENES — CHARACTER[id] = the right/dominant hand only. For the left/secondary hand, use renderIdentity[2] directly as a plain noun phrase.",
	];
}

function buildCharacterPresenceRules(): string[] {
	return [
		"Use CHARACTER[id] in videoPrompt when that character physically acts, reacts, speaks, touches something, or drives the visible motion.",
		"Do not spend videoPrompt clauses restating ordinary character appearance when the image already shows the person.",
		"For ordinary humans already established in the source image, CHARACTER[id] is mainly a continuity handle for the acting subject. Let the motion carry the clause; do not pad it with repeated hair/clothes/face details.",
		'For ordinary vlog creators, use CHARACTER[id] for the first creator action/speaking clause, then use concise pronouns or "the creator" for later ordinary actions so identity does not overpower the motion.',
		"Always use CHARACTER[id] for characters marked videoIdentityRisk=pov or videoIdentityRisk=fragile_form, and for obvious non-standard bodies (POV hands, anthropomorphic animals, giants, robots, hybrids, creatures, mascots) whenever they act, so the backend can preserve the form.",
		"For videoIdentityRisk=fragile_form characters, preserve the body plan through the action itself and the CHARACTER[id] token. Do not keep rewriting the full animal/creature description in every clause.",
		"If a character is off-image, newly entering, partially hidden, or not yet visually anchored by the source image, re-establish them through CHARACTER[id] before relying on pronouns.",
		"If 'Characters visible' is empty, do not use any CHARACTER[id] tokens.",
	];
}

export function buildCharacterRuleSections(
	mode: MediaPromptMode,
): MediaRuleSection[] {
	const sections: MediaRuleSection[] = [
		{
			title:
				mode === "image"
					? "CHARACTER: TOKEN USAGE"
					: "CHARACTER: TOKEN USAGE (VIDEOPROMPT)",
			rules: buildSharedCharacterTokenRules(mode),
		},
		{
			title: "CHARACTER: POV-ONLY TOKEN BEHAVIOR",
			rules: buildPovOnlyCharacterRules(mode),
		},
	];

	if (mode === "video") {
		sections.push({
			title: "CHARACTER: PRESENCE AND IDENTITY DENSITY",
			rules: buildCharacterPresenceRules(),
		});
	}

	return sections;
}
