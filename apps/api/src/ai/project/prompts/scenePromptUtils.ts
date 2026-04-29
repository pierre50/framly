import {
	type SceneDurationOption,
	type SceneSignalMap,
	type VideoVisualStyle,
} from "@framly/shared";

export interface ScenePromptInput {
	order?: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
	transitionType?: string | null;
	imagePromptReady?: boolean;
}

export interface ScenePromptBlueprint extends ScenePromptInput {
	id?: string;
	sceneKeyword?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	sceneSignals?: SceneSignalMap | null;
	goal?: string | null;
	intent?: string | null;
	energy?: string | null;
	ambience?: string | null;
	shotIntent?: string | null;
	startingFrame?: string | null;
	turningPoint?: string | null;
	endingFrame?: string | null;
	cameraFeel?: string | null;
	dramaticFocus?: string | null;
	duration?: number | null;
}

export interface ScenePromptPackage {
	imagePrompt: string;
	videoPrompt: string;
	promptQualityScore: number;
	promptQualityWarnings: string[];
	promptRepairApplied: boolean;
}

export type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export type ScenePromptContext = Pick<
	ScenePromptBlueprint,
	"order" | "storyboardSceneId" | "characterIds" | "transitionType"
>;

export function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function includesSearchPhrase(text: string, phrase: string): boolean {
	const haystack = ` ${normalizeSearchText(text)} `;
	const needle = ` ${normalizeSearchText(phrase)} `;
	return haystack.includes(needle);
}

export function includesAnySearchPhrase(
	text: string,
	phrases: string[],
): boolean {
	return phrases.some((phrase) => includesSearchPhrase(text, phrase));
}

export function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

function cleanFragment(fragment: string): string {
	return fragment
		.trim()
		.replace(/^[,.;:\s]+/, "")
		.replace(/[.]+$/g, "")
		.replace(/\s{2,}/g, " ");
}

export function dedupeClauses(
	fragments: (string | null | undefined)[],
): string[] {
	const seen = new Set<string>();
	const deduped: string[] = [];

	for (const fragment of fragments) {
		const cleaned = cleanFragment(fragment ?? "");
		if (!cleaned) continue;

		const key = cleaned
			.toLowerCase()
			.replace(/[^\w\s]/g, "")
			.replace(/\s+/g, " ")
			.trim();

		if (!key || seen.has(key)) continue;
		seen.add(key);
		deduped.push(cleaned);
	}

	return deduped;
}

export function splitIntoClauses(text: string): string[] {
	return text
		.split(/[,.;\n]+/)
		.map((clause) => clause.trim())
		.filter(Boolean);
}

export const VIDEO_PROMPT_MAX_CLAUSES: Record<SceneDurationOption, number> = {
	3: 3,
	5: 6,
	7: 8,
	10: 10,
};

export function isNarrationThin(
	narration: string | null | undefined,
	duration: SceneDurationOption,
): boolean {
	const cleaned = cleanPrompt(narration);
	if (!cleaned) return true;

	const words = cleaned.split(/\s+/).filter(Boolean);
	const minWords =
		duration === 10 ? 10 : duration === 7 ? 8 : duration === 3 ? 3 : 6;
	const minCharacters =
		duration === 10 ? 74 : duration === 7 ? 52 : duration === 3 ? 18 : 36;

	return words.length < minWords || cleaned.length < minCharacters;
}
