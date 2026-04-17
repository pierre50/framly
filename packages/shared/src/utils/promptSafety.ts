const SENSITIVE_PROMPT_PATTERNS: readonly RegExp[] = [
	/\b(child\s*(porn|porno|sexual|sex|nude|nudity|abuse|rape)|minor\s*(sexual|sex|nude|nudity|rape|porn)|underage\s*(sex|sexual|nude|nudity|porn)|teen\s*sex|prete?en\s*sex|lolicon|loli)\b/i,
	/\b(p[eé]dophil|p[eé]docriminel|incest|inceste|viol(\s+sexuel)?|rape|sexual assault)\b/i,
	/\b(blowjob|deepthroat|anal sex|hardcore|porn|porno|gangbang|cumshot|bukkake|fellation|sodomie)\b/i,
	/\b(nude sex|explicit sex|sexe explicite|contenu sexuel explicite)\b/i,
	/\b(decapitat|behead|dismember|gore|gory|entrails|intestines|severed head|cadavre mutil[eé]|mutilation graphique)\b/i,
	/\b(suicide|kill myself|self[- ]harm|automutilation|me taillader|me suicider|pendaison|overdose volontaire)\b/i,
];

const NEGATED_SENSITIVE_CONTEXT =
	/\b(?:avoid|avoiding|without|no|not|remove|removing|exclude|excluding|forbid|forbidden|ban|banned|pas de|sans|évite(?:r|z)?|retire(?:r|z)?|interdit|aucun|ni)\b[^.!?\n]{0,36}$/i;

export interface SensitivePromptDetectionResult {
	isSensitive: boolean;
}

function isSensitiveMatchNegated(normalized: string, matchIndex: number): boolean {
	const contextWindow = normalized.slice(Math.max(0, matchIndex - 48), matchIndex);
	return NEGATED_SENSITIVE_CONTEXT.test(contextWindow);
}

export function detectSensitivePrompt(
	value: string | null | undefined,
): SensitivePromptDetectionResult {
	const normalized = (value ?? "").replace(/\s+/g, " ").trim();
	if (!normalized) {
		return { isSensitive: false };
	}

	const hasPositiveSensitiveMatch = SENSITIVE_PROMPT_PATTERNS.some((pattern) => {
		const globalPattern = new RegExp(
			pattern.source,
			pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`,
		);

		for (const match of normalized.matchAll(globalPattern)) {
			if (match.index === undefined) continue;
			if (isSensitiveMatchNegated(normalized, match.index)) continue;
			return true;
		}

		return false;
	});

	return {
		isSensitive: hasPositiveSensitiveMatch,
	};
}

export function containsSensitivePromptContent(
	values: Array<string | null | undefined>,
): boolean {
	return values.some((value) => detectSensitivePrompt(value).isSensitive);
}
