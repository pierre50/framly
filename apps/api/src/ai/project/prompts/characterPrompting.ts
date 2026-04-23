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
	const cues = getCharacterVisualCues(character).join(", ");
	return cues ? `${character.label}${age}: ${cues}` : `${character.label}${age}`;
}

export function buildCharacterAnchorText(
	character: ProjectCharacterProfile,
): string {
	const cues = getCharacterPriorityVisualCues(character);
	if (cues.length === 0) return character.label;
	return `${character.label}: ${cues.join(", ")}`;
}

export function buildCharacterIdentityFragment(
	character: ProjectCharacterProfile,
	options?: {
		maxCues?: number;
	},
): string {
	const maxCues = Math.max(1, options?.maxCues ?? 2);
	const cues = getCharacterPriorityVisualCues(character).slice(0, maxCues);
	if (cues.length === 0) return character.label;
	if (cues.length === 1) {
		return `${character.label} with ${cues[0]}`;
	}
	return `${character.label} with ${cues.slice(0, -1).join(", ")} and ${cues[cues.length - 1]}`;
}

export function buildCharacterCanonicalFragment(
	character: ProjectCharacterProfile,
	options?: {
		maxCues?: number;
	},
): string {
	const maxCues = Math.max(1, options?.maxCues ?? 2);
	const cues = getCharacterPriorityVisualCues(character).slice(0, maxCues);
	if (cues.length === 0) return character.label;
	return `${character.label}, ${cues.join(", ")}`;
}

export function promptMentionsCharacter(
	prompt: string,
	character: ProjectCharacterProfile,
): boolean {
	const normalizedPrompt = normalizeText(prompt);
	if (!normalizedPrompt) return false;

	return getCharacterIdentityTerms(character).some((term) => {
		const normalizedTerm = normalizeText(term);
		return normalizedTerm.length > 0 && normalizedPrompt.includes(normalizedTerm);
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

	const requiredCueCount = params.characters.length === 1 ? 2 : 1;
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
				maxCues: Math.max(1, requiredCueCount),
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

	const requiredCueCount = params.characters.length === 1 ? 2 : 1;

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
