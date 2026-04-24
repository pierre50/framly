import type { ProjectCharacterProfile } from "@framly/shared";

function normalizeText(value: string | null | undefined): string {
	return (value ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function dedupePreserveOrder(values: string[]): string[] {
	const seen = new Set<string>();
	const deduped: string[] = [];

	for (const value of values) {
		const trimmed = value.trim();
		const normalized = normalizeText(trimmed);
		if (!normalized || seen.has(normalized)) continue;
		seen.add(normalized);
		deduped.push(trimmed);
	}

	return deduped;
}

export function getCharacterIdentityTerms(
	character: ProjectCharacterProfile,
): string[] {
	return dedupePreserveOrder([
		character.id,
		character.label,
		character.role,
		...character.relationshipNotes,
	]);
}

export function getCharacterVisualCues(
	character: ProjectCharacterProfile,
): string[] {
	return dedupePreserveOrder([
		...character.renderIdentity,
		...character.physicalTraits,
		...character.wardrobe,
		...character.mustKeep,
	]);
}

export function getCharacterPriorityVisualCues(
	character: ProjectCharacterProfile,
): string[] {
	return dedupePreserveOrder([
		...character.renderIdentity,
		...character.mustKeep,
		...character.wardrobe,
		...character.physicalTraits,
	]);
}

export function hasStrongRenderIdentity(
	character: ProjectCharacterProfile,
	minCueCount = 1,
): boolean {
	return dedupePreserveOrder(character.renderIdentity).length >= minCueCount;
}

export function buildCharacterPromptLine(
	character: ProjectCharacterProfile,
): string {
	const age = character.ageApprox?.trim()
		? ` (${character.ageApprox.trim()})`
		: "";
	const label = character.renderIdentity[0] ?? character.label;
	const cues = getCharacterVisualCues(character).join(", ");
	return cues ? `${label}${age}: ${cues}` : `${label}${age}`;
}

export function buildCharacterAnchorText(
	character: ProjectCharacterProfile,
): string {
	const label = character.renderIdentity[0] ?? character.label;
	const cues = getCharacterPriorityVisualCues(character).filter((c) => c !== label);
	if (cues.length === 0) return label;
	return `${label}: ${cues.join(", ")}`;
}

export function buildCharacterIdentityFragment(
	character: ProjectCharacterProfile,
	options?: {
		maxCues?: number;
	},
): string {
	const maxCues = Math.max(1, options?.maxCues ?? 2);
	// Prefer renderIdentity[0] as the anchor label — it's the English visual type
	// (e.g. "anthropomorphic tiger") rather than a potentially non-English character.label.
	const label = character.renderIdentity[0] ?? character.label;
	const detailCues = getCharacterPriorityVisualCues(character)
		.filter((c) => c !== label)
		.slice(0, maxCues);
	if (detailCues.length === 0) return label;
	if (detailCues.length === 1) return `${label} with ${detailCues[0]}`;
	return `${label} with ${detailCues.slice(0, -1).join(", ")} and ${detailCues[detailCues.length - 1]}`;
}

export function buildCharacterCanonicalFragment(
	character: ProjectCharacterProfile,
	options?: {
		maxCues?: number;
	},
): string {
	const maxCues = Math.max(1, options?.maxCues ?? 2);
	const label = character.renderIdentity[0] ?? character.label;
	const cues = getCharacterPriorityVisualCues(character)
		.filter((c) => c !== label)
		.slice(0, maxCues);
	if (cues.length === 0) return label;
	return `${label}, ${cues.join(", ")}`;
}

export function promptMentionsCharacter(
	prompt: string,
	character: ProjectCharacterProfile,
): boolean {
	const normalizedPrompt = normalizeText(prompt);
	if (!normalizedPrompt) return false;

	// Check identity terms (id, label, role — may be non-English)
	if (
		getCharacterIdentityTerms(character).some((term) => {
			const normalizedTerm = normalizeText(term);
			return normalizedTerm.length > 0 && normalizedPrompt.includes(normalizedTerm);
		})
	) {
		return true;
	}

	// Also match via renderIdentity — the English visual description the LLM uses in prompts.
	// Character labels can be non-English (e.g. "tigre") while prompts say "anthropomorphic tiger".
	return character.renderIdentity.some((term) => {
		const normalizedTerm = normalizeText(term);
		return normalizedTerm.length > 1 && normalizedPrompt.includes(normalizedTerm);
	});
}

export function countCharacterCueMatches(
	prompt: string,
	character: ProjectCharacterProfile,
): number {
	const normalizedPrompt = normalizeText(prompt);
	if (!normalizedPrompt) return 0;

	return getCharacterVisualCues(character).reduce((count, cue) => {
		const normalizedCue = normalizeText(cue);
		if (!normalizedCue) return count;
		return normalizedPrompt.includes(normalizedCue) ? count + 1 : count;
	}, 0);
}

export function getCharacterCoverageStatus(params: {
	prompt: string;
	character: ProjectCharacterProfile;
	requiredCueCount?: number;
}): {
	mentionsCharacter: boolean;
	matchedCueCount: number;
	requiredCueCount: number;
	missingCueCount: number;
} {
	const mentionsCharacter = promptMentionsCharacter(
		params.prompt,
		params.character,
	);
	const availableCueCount = getCharacterPriorityVisualCues(
		params.character,
	).length;
	const requiredCueCount =
		availableCueCount === 0
			? 0
			: Math.min(params.requiredCueCount ?? 1, availableCueCount);
	const matchedCueCount = mentionsCharacter
		? countCharacterCueMatches(params.prompt, params.character)
		: 0;

	return {
		mentionsCharacter,
		matchedCueCount,
		requiredCueCount,
		missingCueCount: Math.max(requiredCueCount - matchedCueCount, 0),
	};
}

export function buildSceneIdentityReinforcement(params: {
	prompt: string;
	characters: ProjectCharacterProfile[];
}): string | null {
	if (params.characters.length === 0) return null;

	const requiredCueCount = 2;
	const fragments = params.characters
		.map((character) => {
			const coverage = getCharacterCoverageStatus({
				prompt: params.prompt,
				character,
				requiredCueCount,
			});
			if (
				coverage.mentionsCharacter &&
				coverage.missingCueCount === 0
			) {
				return null;
			}

			return buildCharacterIdentityFragment(character, {
				maxCues: Math.max(2, requiredCueCount),
			});
		})
		.filter((fragment): fragment is string => Boolean(fragment));

	return fragments.length > 0 ? fragments.join("; ") : null;
}

export function promptHasSceneCharacterCoverage(params: {
	prompt: string;
	characters: ProjectCharacterProfile[];
}): boolean {
	if (params.characters.length === 0) return true;

	const requiredCueCount = 2;

	return params.characters.every((character) => {
		const coverage = getCharacterCoverageStatus({
			prompt: params.prompt,
			character,
			requiredCueCount,
		});
		if (!coverage.mentionsCharacter) {
			return false;
		}
		return coverage.matchedCueCount >= coverage.requiredCueCount;
	});
}
