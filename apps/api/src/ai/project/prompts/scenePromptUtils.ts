import {
	normalizeVideoVisualStyle,
	type SceneDurationOption,
	type SceneSignalMap,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";

// ─── Types ───────────────────────────────────────────────────────────────────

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
	order?: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
	sceneKeyword?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	transitionType?: string | null;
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

export interface VisualStyleRule {
	enforceNoHumans?: boolean;
	positiveImageHints?: string[];
	positiveVideoHints?: string[];
	negativeImagePatterns?: RegExp[];
	contextKeywords?: string[];
}

export type SceneIntent =
	| "hook"
	| "setup"
	| "development"
	| "escalation"
	| "reveal"
	| "climax"
	| "payoff"
	| "release";

export type ScenePromptContext = Pick<
	ScenePromptBlueprint,
	"order" | "storyboardSceneId" | "characterIds" | "transitionType"
>;

// ─── Constants ────────────────────────────────────────────────────────────────

export const DEFAULT_IMAGE_STYLE =
	"vertical 9:16 hyperreal capture, instantly readable mobile composition, dominant foreground subject, believable natural or neutral light, grounded texture, clean background separation";


export const GENERIC_SHORT_PHRASES = new Set([
	"scene",
	"vertical",
	"keyframe",
	"dramatic",
	"composition",
	"illustrate",
	"focus",
	"subject",
	"style",
]);

export const GENERIC_PLACEHOLDER_PATTERNS = [
	/\bthe central subject\b/i,
	/\bcentral subject\b/i,
	/\bsingle decisive visual moment showing:\s*the central subject\b/i,
	/\bmain subject is clearly isolated\b/i,
	/\beasy to read instantly\b/i,
];

export const META_PROMPT_CLAUSE_PATTERNS = [
	/\bmain subject\b/i,
	/\bvertical 9:16\b/i,
	/\bkeyframe\b/i,
	/\bsingle decisive visual moment\b/i,
	/\bnegative space\b/i,
	/\breadable silhouette\b/i,
	/\blayered depth\b/i,
	/\bmobile read\b/i,
	/\bclean focal hierarchy\b/i,
	/\bgrounded visual logic\b/i,
	/\bmobile-first clarity\b/i,
	/\benvironment must visibly reflect\b/i,
	/\binclude layered depth\b/i,
	/\bkeep one dominant focal point\b/i,
];

export const BANNED_IMAGE_PROMPT_PATTERNS = [
	/\bvoici l['']idee cle\b/i,
	/\bcette etape developpe\b/i,
	/\bau final\b/i,
	/\bthe project consists of\b/i,
	/\ble projet consiste\b/i,
	/\bla premiere scene\b/i,
	/^\s*clothing\s*$/i,
	/^\s*props\s*$/i,
	/^\s*atmosphere\s*$/i,
	/^\s*clothing,\s*props\s*$/i,
];

// TikTok content safety: block explicit blood/gore/direct violence in image prompts
// Implied or offscreen violence (reactions, aftermath, expressions) is allowed
export const GORE_IMAGE_PROMPT_PATTERNS = [
	/\bblood(y|soaked|splatter|pool|stained|ied|ing)\b/i,
	/\bblood(?:y)? (?:wound|face|hands|ground|floor|chest)\b/i,
	/\bsevered\b/i,
	/\bimpaled?\b/i,
	/\bgore\b/i,
	/\beviscerat/i,
	/\bdecapitat/i,
	/\bopen wound/i,
	/\bknife (?:through|buried in|into|in(?:to)? (?:his|her|the)) (?:chest|heart|body|stomach|back)\b/i,
	/\bsword (?:through|buried in|into|in(?:to)? (?:his|her|the)) (?:chest|heart|body|stomach|back)\b/i,
	/\bstabbed (?:through|in(?: the)?)\b/i,
];

export const HUMAN_REFERENCE_PATTERNS = [
	/\b(diver|swimmer|person|people|human|figure|figures|man|woman|boy|girl|presenter|host|observer|narrator|crowd|lounging)\b/i,
	/\b(hand|hands|arm|arms|leg|legs|face|eyes?|mouth|shoulder|torso|body|bodies)\b/i,
	/\b(grasping|staring|looking up|looking down|walking|standing|lounging)\b/i,
	/\bconfusion\b/i,
];

const CONSTRUCTION_CONFLICT_PATTERNS = [
	/\bempty indoor swimming pool\b/i,
	/\bliminal emptiness\b/i,
	/\babandoned leisure-center stillness\b/i,
	/\bechoing silence\b/i,
	/\bimpossible staircase\b/i,
	/\bdreamcore atmosphere\b/i,
	/\bsoft haze\b/i,
	/\bslightly unreal geometry\b/i,
	/\bmirror-still water with faint reflections and almost no ripple\b/i,
	/\bsoft diffused daylight filtering through frosted skylights\b/i,
];

const DOCUMENTARY_CONFLICT_PATTERNS = [
	/\bhistorically grounded architecture\b/i,
	/\bexact era\b/i,
	/\banachronistic styling\b/i,
	/\blate roman empire\b/i,
	/\blegionaries\b/i,
	/\bimperial standards\b/i,
];

const EDITORIAL_CONFLICT_PATTERNS = [
	/\bvhs\b/i,
	/\bbroadcast\b/i,
	/\bsurveillance\b/i,
	/\bcctv\b/i,
	/\blow-poly\b/i,
	/\bps2\b/i,
	/\brecovered tape\b/i,
	/\bsignal loss\b/i,
];

const DREAMCORE_CONFLICT_PATTERNS = [
	/\bcctv\b/i,
	/\bsurveillance\b/i,
	/\bemergency alert\b/i,
];

const LIMINAL_CONFLICT_PATTERNS = [/\bcrowd\b/i, /\bcrowded\b/i, /\bparty\b/i];

export const VIDEO_VISUAL_STYLE_RULES: Partial<
	Record<CanonicalVisualStyle, VisualStyleRule>
> = {
	historical: {
		positiveImageHints: [
			"historically grounded architecture, props, clothing, and material culture tied to the exact era",
			"one visible historical consequence, public routine, or power shift that makes the moment feel documented rather than mythic",
		],
		positiveVideoHints: [
			"one visible historical consequence, shift in control, or public action becoming legible inside the shot",
		],
	},
	science: {
		positiveImageHints: [
			"a clear visible mechanism, concrete bodily or physical cause and effect, and educational readability",
			"one readable reaction clue proving the mechanism in the same frame",
		],
		positiveVideoHints: [
			"one visible mechanism or reaction becoming obvious during the shot",
			"clear cause then reaction then outcome, without abstract filler",
		],
	},
	documentary: {
		positiveImageHints: [
			"observational realism, believable environment detail, and grounded documentary clarity",
			"one proof detail, trace of labor, or lived routine making the frame feel truly observed",
		],
		positiveVideoHints: [
			"grounded handheld or documentary motion tied to one visible real-world action",
			"one process step, proof detail, or human gesture that feels captured on location",
		],
		negativeImagePatterns: DOCUMENTARY_CONFLICT_PATTERNS,
	},
	construction: {
		positiveImageHints: [
			"visible construction stages, grounded materials, chantier tools, and clear site continuity",
		],
		positiveVideoHints: [
			"one readable build-stage action with tools, materials, or spatial change visible",
		],
		negativeImagePatterns: CONSTRUCTION_CONFLICT_PATTERNS,
		contextKeywords: [
			"construction",
			"chantier",
			"travaux",
			"renovation",
			"restoration",
			"makeover",
			"before after",
			"avant apres",
			"terrassement",
			"excavation",
			"bassin",
		],
	},
	before_after: {
		positiveImageHints: [
			"clear transformation contrast between the initial state and the finished upgraded result",
		],
		positiveVideoHints: [
			"one satisfying reveal clarifying the transformation in seconds",
		],
	},
	restoration: {
		positiveImageHints: [
			"aged materials, repair detail, tactile restoration progress, and visible renewal",
		],
		positiveVideoHints: [
			"one tactile repair gesture or renewal beat becoming obvious during the move",
		],
	},
	makeover: {
		positiveImageHints: [
			"polished visual upgrade, premium reveal energy, and a satisfying transformed final state",
		],
		positiveVideoHints: [
			"one premium reveal or styling upgrade beat with strong payoff",
		],
	},
	what_if: {
		positiveImageHints: [
			"a clearly altered reality with one immediate visual divergence from the normal world, but grounded in believable everyday materials and social behavior",
			"ordinary infrastructure, routine, or public behavior proving the changed rule without needing explanation",
		],
		positiveVideoHints: [
			"an immediate hook-first reveal of the changed world or its consequence with grounded physical logic",
			"captured-reality movement showing the altered rule affecting normal life in real time",
		],
	},
	mashup: {
		positiveImageHints: [
			"one impossible but readable collision of worlds, eras, or symbols with specific social, material, or status clues from both sides",
			"one believable shared environment where both worlds visibly coexist at the same time",
		],
		positiveVideoHints: [
			"one sharp reveal making the crossover readable at a glance through grounded behavior or interaction",
			"physical interaction between both world logics, not just stylized contrast",
		],
	},
	absurd: {
		positiveImageHints: [
			"one bold ridiculous visual contradiction that stays easy to understand at a glance, with ordinary behavior, social texture, and hyperreal everyday detail",
		],
		positiveVideoHints: [
			"one comedic reveal or ordinary absurd action that escalates the beat cleanly without losing realism",
		],
	},
	body: {
		positiveImageHints: [
			"visible bodily stress, physical weakness, survival signals, or medical realism made easy to read",
			"hyperreal skin, breath, posture, strain, or contact detail proving the symptom physically",
		],
		positiveVideoHints: [
			"one direct bodily signal or physical response becoming obvious in the shot",
			"body-scale movement and timing that make the physical state feel real rather than performed",
		],
	},
	mental: {
		positiveImageHints: [
			"subjective perception shifts, emotional unease, isolation, or mental strain made visually coherent",
			"believable routine detail, blocking, or environment drift that makes the inner state visible without fantasy polish",
		],
		positiveVideoHints: [
			"one subjective perception shift or emotional drift guiding the motion",
			"subtle repetition, hesitation, gaze error, or spatial unease rather than dramatic acting",
		],
	},
	pov: {
		positiveImageHints: [
			"direct experiential framing, immediate sensory detail, and first-person-feeling immersion",
			"foreground contact, body-scale depth, and believable reach or obstacle distance",
		],
		positiveVideoHints: [
			"an immediate in-the-body reveal with direct sensory motion",
			"physically credible first-person movement tied to balance, reach, contact, or impact distance",
		],
	},
	dreamcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"pastel nostalgia, dreamy emptiness, soft blur, emotionally loaded stillness",
			"remembered-object specificity, faded surfaces, and half-real spatial continuity",
		],
		positiveVideoHints: [
			"a soft drifting move that keeps the scene empty, slow, and emotionally suspended",
			"tiny ambient movement like curtains, reflections, water, haze, or fluorescent shimmer",
		],
		negativeImagePatterns: DREAMCORE_CONFLICT_PATTERNS,
	},
	liminal: {
		enforceNoHumans: true,
		positiveImageHints: [
			"transitional architecture, eerie silence, flat artificial light, unsettling normality",
			"ordinary signage, floor texture, seating, or water detail that should feel safe but does not",
		],
		positiveVideoHints: [
			"a slow architectural glide deepening silence, emptiness, and suspended unease",
			"held-frame wrongness or tiny spatial inconsistency becoming more noticeable over time",
		],
		negativeImagePatterns: LIMINAL_CONFLICT_PATTERNS,
	},
	weirdcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"strange signage, childlike unease, broken spatial logic, internet-born surrealism",
			"literal wrongness that reads fast: wrong text, wrong object, wrong room logic, wrong smiling cue",
		],
		positiveVideoHints: [
			"an uncanny reveal exposing one broken rule or sign in a readable way",
			"simple wrong motion or system break rather than visual overload",
		],
	},
	analog_horror: {
		enforceNoHumans: true,
		positiveImageHints: [
			"degraded analog media texture, surveillance dread, ominous archival atmosphere",
			"small but undeniable recorded anomaly inside a credible monitored frame",
		],
		positiveVideoHints: [
			"an archival or surveillance move revealing one stronger anomaly or threat clue",
			"evidence accumulation through signal issues, timing drift, or monitored irregularity",
		],
	},
	archive_vhs: {
		enforceNoHumans: true,
		positiveImageHints: [
			"dated documentary texture, recovered recording feel, VHS or broadcast wear, found-footage credibility",
			"real broadcast or tape-document logic, not a generic retro filter",
		],
		positiveVideoHints: [
			"a tape-like reveal that feels like real recovered footage, not polished cinema",
			"period camera behavior, modest zooms, handheld correction, and real recording artifacts",
		],
	},
	ps2: {
		enforceNoHumans: true,
		positiveImageHints: [
			"PS2-era nostalgia, low-poly geometry, foggy digital depth, retro game-space emptiness",
			"one readable level landmark, route, trigger area, or gameplay clue anchoring the frame",
		],
		positiveVideoHints: [
			"an old-game drift through a readable low-poly space with one memorable landmark",
			"controller-like movement, engine logic, or level-response motion instead of cinematic camera language",
		],
	},
	disposable_film: {
		positiveImageHints: [
			"direct flash feel, candid framing, grain, imperfect memory texture, lived-in realism",
			"messy crop, room residue, sweat, blur, red-eye energy, and accidental social timing",
		],
		positiveVideoHints: [
			"a loose candid handheld motion that feels captured in the moment",
			"imperfect memory motion and social timing rather than polished montage rhythm",
		],
	},
	street_interview: {
		positiveImageHints: [
			"raw daytime vertical smartphone street interview, chest-up medium close-up, slight three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame, interviewee never holds the microphone, ordinary public background, calm imperfect daylight, charismatic natural woman, composed expressive face, realistic skin texture, no beauty filter, no cinematic grading, no nighttime reenactment",
		],
		positiveVideoHints: [
			"locked handheld daytime street-interview framing, chest-up medium close-up, interviewer-held microphone remains visible, subject stays planted and speaks naturally with subtle mouth movement, no walking, no push-in, no orbit, no cutaway, no text overlays",
		],
	},
	editorial: {
		positiveImageHints: [
			"intentional styling, sculpted light, premium composition, fashion-image precision",
			"material honesty, strong silhouette, and premium realism without glossy AI luxury sheen",
		],
		positiveVideoHints: [
			"a controlled premium reveal around silhouette, texture, or pose",
			"intentional editorial capture energy rather than perfume-ad cinematic motion",
		],
		negativeImagePatterns: EDITORIAL_CONFLICT_PATTERNS,
	},
};

// ─── Utility functions ────────────────────────────────────────────────────────

export function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

export function includesSearchPhrase(text: string, phrase: string): boolean {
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

export function normalizeConceptText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

export function normalizeNarrationText(text?: string | null): string | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;

	return cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();
}

export function hasAnyKeyword(text: string, keywords: string[]): boolean {
	return keywords.some((keyword) => text.includes(keyword));
}

export function hasKeywordRegex(text: string, patterns: RegExp[]): boolean {
	return patterns.some((pattern) => pattern.test(text));
}

export function getVisualStyleRule(
	visualStyle?: VideoVisualStyle,
): VisualStyleRule | undefined {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	return VIDEO_VISUAL_STYLE_RULES[normalizedStyle];
}

export function getContextText(
	parts: Array<string | null | undefined>,
): string {
	return parts.filter(Boolean).join(" ").trim();
}

export function getSceneSignalFragments(
	sceneSignals?: SceneSignalMap | null,
): string[] {
	if (!sceneSignals) return [];
	return Object.values(sceneSignals)
		.map((value) => cleanPrompt(value))
		.filter((value): value is string => Boolean(value));
}

export function isMetaPromptClause(clause: string): boolean {
	return META_PROMPT_CLAUSE_PATTERNS.some((pattern) => pattern.test(clause));
}

export function containsHumanReference(text?: string | null): boolean {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return false;

	return HUMAN_REFERENCE_PATTERNS.some((pattern) => pattern.test(cleaned));
}

export function cleanFragment(fragment: string): string {
	return fragment
		.trim()
		.replace(/^[,.;:\s]+/, "")
		.replace(/[.]+$/g, "")
		.replace(/\s{2,}/g, " ");
}

export function filterPromptClauses(clauses: string[]): string[] {
	return clauses.filter((clause) => {
		if (!clause) return false;
		if (isMetaPromptClause(clause)) return false;
		if (BANNED_IMAGE_PROMPT_PATTERNS.some((pattern) => pattern.test(clause)))
			return false;
		if (GORE_IMAGE_PROMPT_PATTERNS.some((pattern) => pattern.test(clause)))
			return false;
		return true;
	});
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

export const VIDEO_PROMPT_MAX_CLAUSES: Record<SceneDurationOption, number> = { 3: 3, 5: 6, 7: 8, 10: 10 };
export const VIDEO_PROMPT_MIN_CLAUSES: Record<SceneDurationOption, number> = { 3: 3, 5: 4, 7: 6, 10: 8 };

export function isVideoPromptUnderclause(
	videoPrompt: string | null | undefined,
	duration: SceneDurationOption,
): boolean {
	if (!videoPrompt) return true;
	const normalized = videoPrompt.replace(/[.!?]+/g, ",").replace(/,\s*,+/g, ",");
	const clauses = normalized.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
	return clauses.length < VIDEO_PROMPT_MIN_CLAUSES[duration];
}

export function clampVideoPromptClauses(
	videoPrompt: string | null | undefined,
	duration: SceneDurationOption,
): string | null {
	if (!videoPrompt) return null;
	// Normalize sentence separators to commas so the clamp applies regardless of model output format
	const normalized = videoPrompt
		.replace(/[.!?]+\s+/g, ", ")
		.replace(/[.!?]+$/, "")
		.replace(/,\s*,+/g, ", ")
		.trim();
	const clauses = normalized.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
	const max = VIDEO_PROMPT_MAX_CLAUSES[duration];
	return clauses.slice(0, max).join(", ");
}

export function joinUniquePromptSegments(
	segments: Array<string | null | undefined>,
	delimiter = " ",
): string {
	const seen = new Set<string>();
	const unique: string[] = [];

	for (const segment of segments) {
		const cleaned = cleanPrompt(segment);
		if (!cleaned) continue;
		const key = cleaned
			.toLowerCase()
			.replace(/[.,;:!?]+/g, "")
			.replace(/\s+/g, " ")
			.trim();
		if (!key || seen.has(key)) continue;
		seen.add(key);
		unique.push(cleaned);
	}

	return unique.join(delimiter);
}

export function normalizedPromptKey(value: string | null | undefined): string {
	const cleaned = cleanPrompt(value);
	if (!cleaned) return "";

	return cleaned
		.toLowerCase()
		.replace(/[.,;:!?]+/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

export function appendPromptSegmentIfMissing(
	base: string,
	segment: string | null | undefined,
): string | null {
	const cleanedSegment = cleanPrompt(segment);
	if (!cleanedSegment) return null;
	const baseKey = normalizedPromptKey(base);
	const segmentKey = normalizedPromptKey(cleanedSegment);
	if (!segmentKey || baseKey.includes(segmentKey)) {
		return null;
	}
	return cleanedSegment;
}

export function isNarrationThin(
	narration: string | null | undefined,
	duration: SceneDurationOption,
): boolean {
	const cleaned = cleanPrompt(narration);
	if (!cleaned) return true;

	const words = cleaned.split(/\s+/).filter(Boolean);
	const minWords = duration === 10 ? 10 : duration === 7 ? 8 : duration === 3 ? 3 : 6;
	const minCharacters = duration === 10 ? 74 : duration === 7 ? 52 : duration === 3 ? 18 : 36;

	return words.length < minWords || cleaned.length < minCharacters;
}

export function isPromptTooThin(prompt: string): boolean {
	const normalized = prompt.toLowerCase();
	const words = normalized.split(/\s+/).filter(Boolean);

	if (words.length < 18) {
		return true;
	}

	const genericWordCount = words.filter((word) =>
		GENERIC_SHORT_PHRASES.has(word.replace(/[.,:;]/g, "")),
	).length;

	return genericWordCount >= Math.ceil(words.length / 3);
}

export function isPromptGenericPlaceholder(prompt: string): boolean {
	const normalized = prompt.trim();
	if (!normalized) return true;

	return GENERIC_PLACEHOLDER_PATTERNS.some((pattern) =>
		pattern.test(normalized),
	);
}


export function resolveStyleString(options?: {
	template?: VideoTemplate;
	visualStyle?: VideoVisualStyle;
	style?: string | null;
}): string {
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	if (normalizedStyle === "street_interview") {
		return VIDEO_VISUAL_STYLE_STYLES[normalizedStyle];
	}

	const explicitStyle = cleanPrompt(options?.style);
	if (explicitStyle) return explicitStyle;

	const parts = [
		options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null,
		VIDEO_VISUAL_STYLE_STYLES[normalizedStyle],
	].filter(Boolean);

	return parts.join(", ") || DEFAULT_IMAGE_STYLE;
}
