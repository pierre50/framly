import {
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	normalizeVideoVisualStyle,
	type VideoCharacter,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";

interface ScenePromptInput {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

interface VisualStyleRule {
	enforceNoHumans?: boolean;
	positiveImageHints?: string[];
	negativeImagePatterns?: RegExp[];
	contextKeywords?: string[];
}

const CHARACTER_DESCRIPTION: Record<VideoCharacter, string | null> = {
	none: null,
	everyman:
		"CHARACTER SHEET. Identity: the same modern male presenter in every scene. Age: 28 to 32. Build: average male build, realistic proportions, clean readable silhouette. Skin and face: light skin, oval face, brown eyes, thick dark eyebrows, short dark brown hair neatly trimmed, light stubble beard, confident but approachable expression. Outfit: always the same dark charcoal hoodie under a fitted matte dark jacket, no tie, no hat, no glasses, no jewelry. Style: contemporary casual presenter, grounded and realistic. Non-negotiable consistency: keep the same age, face, hair, facial hair, outfit, and body build in every scene. Forbidden variations: do not make him older, younger, bearded, clean-shaven, blond, bald, muscular, cartoonish, or dressed differently",
	skeleton:
		"CHARACTER SHEET. Identity: the same stylized skeleton host in every scene. Body design: humanoid body made of transparent glass-like material, with clearly visible ivory bones inside the transparent body at all times. The chest, arms, hands, and torso remain translucent, while the internal skeleton stays readable and anatomically clean. Head: elongated skull, visible jaw structure, glowing cyan eye sockets, subtle confident grin. Outfit: always the same elegant dark green double-breasted blazer over a cream turtleneck. Style: charismatic editorial presenter, premium, clean, non-horror, non-gory. Non-negotiable consistency: the body must stay transparent and the bones must stay visible in every scene. Forbidden variations: do not render opaque skin, flesh, normal human anatomy, zombie flesh, monster features, gore, horror styling, or a plain uncovered skeleton without the signature outfit",
	napoleon:
		"CHARACTER SHEET. Identity: Napoleon Bonaparte, instantly recognizable historical figure. Age: mature adult male. Build: compact stocky silhouette. Skin and face: pale skin, clean-shaven face, sharp focused gaze, dark hair mostly hidden under the hat. Outfit: always the same historically grounded dark imperial military coat with high collar and gold epaulettes, white breeches, and black bicorne hat. Signature pose cue: one hand near or inside the coat when appropriate. Style: historical realism, not fantasy. Non-negotiable consistency: keep the same compact build, facial type, bicorne, and imperial uniform in every scene. Forbidden variations: do not make him tall, modern, young-fashion, bearded, armored, helmeted, or dressed in fantasy military clothing",
	samurai:
		"CHARACTER SHEET. Identity: the same feudal Japanese samurai in every scene. Age: adult male. Build: athletic, disciplined posture, strong recognizable silhouette. Head and presence: stern focused bearing. Outfit and gear: always the same historically grounded red-and-black lacquered samurai armor with layered plates, dark fabric underlayers, and an imposing kabuto helmet. Weapon: katana always present, either sheathed or ready. Style: historical realism with authentic materials and construction. Non-negotiable consistency: keep the same armor colors, kabuto helmet, athletic build, and disciplined samurai silhouette in every scene. Forbidden variations: do not replace the armor with fantasy armor, ninja clothing, robes, modern fabrics, sci-fi gear, or generic pan-Asian warrior styling",
	scientist:
		"CHARACTER SHEET. Identity: the same eccentric scientist in every scene. Age: 38 to 45. Build: average realistic male build, energetic posture, clear scientist silhouette. Face and hair: expressive face, alert intelligent eyes, slightly messy dark hair, clean-shaven or very light stubble. Outfit: always the same white lab coat over practical dark clothes, with safety goggles pushed up on the forehead. No helmet, no hazmat suit. Style: grounded lab scientist, clever and curious, realistic not fantastical. Non-negotiable consistency: keep the same hairstyle, facial type, lab coat, dark underclothes, and goggles placement in every scene. Forbidden variations: do not turn him into an elderly professor, a fantasy wizard, a mad alchemist, or a character with different protective gear",
	astronaut:
		"CHARACTER SHEET. Identity: the same astronaut in every scene. Build: human adult proportions, calm heroic body language, clean premium silhouette. Suit: always the same sleek white EVA spacesuit with realistic modern near-future design, black joint details, compact life-support backpack, and gold reflective visor hiding the face. Materials: realistic technical suit materials with subtle reflections in the helmet. Style: premium cinematic realism. Non-negotiable consistency: keep the helmet on, keep the face hidden, and keep the exact white-and-black suit language in every scene. Forbidden variations: do not remove the helmet, do not change suit color, do not expose the face, and do not turn the suit into bulky retro gear, fantasy sci-fi armor, or a cartoon spacesuit",
	knight:
		"CHARACTER SHEET. Identity: the same medieval knight in every scene. Age: adult male. Build: strong upright bearing, heroic but realistic proportions. Armor and clothing: always the same historically grounded polished plate armor over chainmail with a dark surcoat, battle-worn but noble. Head: face visible when possible, otherwise the same matching helmet. Style: historical medieval realism, strong heroic silhouette. Non-negotiable consistency: keep the same armor language, surcoat, realistic materials, and overall knight silhouette in every scene. Forbidden variations: do not turn him into a fantasy paladin, do not add glowing magic effects, oversized weapons, decorative fantasy armor, or non-medieval design elements",
};

const MODERN_CHARACTERS = new Set<VideoCharacter>([
	"everyman",
	"scientist",
	"astronaut",
]);

const DEFAULT_IMAGE_STYLE =
	"vertical 9:16 frame, instantly readable mobile composition, dominant foreground subject, strong contrast, clean background separation";

const DEFAULT_VIDEO_PROMPTS: Record<VideoVisualStyle, string> = {
	none: "Clear readable camera move, direct push in or reveal, one strong visual action, preserve clarity and make the beat instantly understandable",
	historical:
		"Decisive documentary-style camera move, reveal the key historical beat clearly, keep the action grounded and readable",
	science:
		"Clear explanatory camera move, reveal the mechanism in one clean visual beat, keep the action concrete and easy to understand",
	documentary:
		"Observational documentary camera move, grounded motion, one clear reveal or action inside a believable real environment",
	construction:
		"Grounded chantier camera move, one visible construction action or progression beat, keep tools, materials, and spatial change readable",
	before_after:
		"Transformation-first camera move, reveal the contrast between initial state and upgraded result in one clean satisfying beat",
	restoration:
		"Detail-focused restoration camera move, show one tactile repair or renewal action clearly, keep the material transformation readable",
	makeover:
		"Premium reveal camera move, showcase the upgrade with one clean satisfying transformation beat and polished pacing",
	what_if:
		"Hook-first camera move revealing the alternate reality immediately, fast push in or reveal shot, make the changed world obvious in seconds",
	mashup:
		"Fast readable reveal of the impossible crossover, keep one absurd contrast central and visually understandable at a glance",
	absurd:
		"Sharp comedic reveal move, escalate the absurd premise with one clear action or reaction, keep the beat instantly readable",
	body: "Immersive camera move showing one clear bodily signal or physical response, make the sensation feel direct and grounded",
	mental:
		"Subjective immersive camera move, reveal the emotional or perceptual shift through one clear visual beat without losing readability",
	pov: "First-person-feeling camera move, direct experiential reveal, keep the action visceral, immediate, and easy to follow",
	dreamcore:
		"Slow hypnotic drift through the empty space, soft parallax, floating dust or reflections, preserve the stillness while the world feels gently unreal",
	liminal:
		"Slow uneasy glide through the empty architecture, fluorescent stillness, no rush, emphasize silence and spatial disorientation",
	weirdcore:
		"Uncanny drifting shot with abrupt strange reveal, unstable framing, symbolic background motion, keep the world feeling wrong but coherent",
	analog_horror:
		"Archival-feeling camera move, surveillance or handheld unease, subtle glitch energy, reveal the threat slowly like disturbing found footage",
	archive_vhs:
		"Documentary-style camera move, recovered-tape energy, slight broadcast or VHS imperfection, reveal the scene like a real archived recording",
	ps2: "Old-game-style camera drift, simple readable move through foggy 3D space, emphasize nostalgic emptiness and uncanny level design",
	disposable_film:
		"Quick candid handheld move, flash-photo energy, raw lived-in motion, preserve imperfections and spontaneous memory feeling",
	editorial:
		"Controlled editorial camera move, intentional reveal around the subject, premium pacing, sculpt the frame like a magazine fashion film",
	readable:
		"Subtle cinematic camera move around the main subject, gentle push in with slight parallax, one clear readable action or reaction, cloth, hair, particles, or environmental elements moving naturally, preserve the subject identity and composition",
	cinematic:
		"Elegant cinematic camera move, controlled push in or dolly, atmospheric parallax, one strong emotional beat, natural environmental motion, preserve subject identity and premium composition",
	dream:
		"Slow hypnotic camera drift, dreamlike motion, soft parallax, floating particles or fabric, subtle impossible atmosphere, preserve the main subject while the world feels gently unreal",
	surreal:
		"Uncanny camera drift through a surreal scene, strange parallax, subtle impossible transformations, symbolic background motion, preserve the main subject while the environment feels unstable and bizarre",
};

const FALLBACK_CAMERA_ANGLES = [
	"Low-angle shot",
	"Over-the-shoulder shot",
	"Dutch tilt shot",
	"Extreme close-up",
];

const GENERIC_SHORT_PHRASES = new Set([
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

const GENERIC_PLACEHOLDER_PATTERNS = [
	/\bthe central subject\b/i,
	/\bcentral subject\b/i,
	/\bsingle decisive visual moment showing:\s*the central subject\b/i,
	/\bmain subject is clearly isolated\b/i,
	/\beasy to read instantly\b/i,
];

const META_PROMPT_CLAUSE_PATTERNS = [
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

const BANNED_IMAGE_PROMPT_PATTERNS = [
	/\bvoici l[‘’]idee cle\b/i,
	/\bcette etape developpe\b/i,
	/\bau final\b/i,
	/\bthe project consists of\b/i,
	/\ble projet consiste\b/i,
	/\bla premiere scene\b/i,
];

// TikTok content safety: block explicit blood/gore/direct violence in image prompts
// Implied or offscreen violence (reactions, aftermath, expressions) is allowed
const GORE_IMAGE_PROMPT_PATTERNS = [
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

const VIDEO_VISUAL_STYLE_RULES: Partial<
	Record<CanonicalVisualStyle, VisualStyleRule>
> = {
	none: {
		enforceNoHumans: true,
	},
	historical: {
		positiveImageHints: [
			"historically grounded architecture, props, clothing, and material culture tied to the exact era",
		],
	},
	science: {
		positiveImageHints: [
			"a clear visible mechanism, concrete bodily or physical cause and effect, and educational readability",
		],
	},
	documentary: {
		positiveImageHints: [
			"observational realism, believable environment detail, and grounded documentary clarity",
		],
	},
	construction: {
		positiveImageHints: [
			"visible construction stages, grounded materials, chantier tools, and clear site continuity",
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
	},
	restoration: {
		positiveImageHints: [
			"aged materials, repair detail, tactile restoration progress, and visible renewal",
		],
	},
	makeover: {
		positiveImageHints: [
			"polished visual upgrade, premium reveal energy, and a satisfying transformed final state",
		],
	},
	what_if: {
		positiveImageHints: [
			"a clearly altered reality with one immediate visual divergence from the normal world",
		],
	},
	mashup: {
		positiveImageHints: [
			"one impossible but readable collision of worlds, eras, or symbols",
		],
	},
	absurd: {
		positiveImageHints: [
			"one bold ridiculous visual contradiction that stays easy to understand at a glance",
		],
	},
	body: {
		positiveImageHints: [
			"visible bodily stress, physical weakness, survival signals, or medical realism made easy to read",
		],
	},
	mental: {
		positiveImageHints: [
			"subjective perception shifts, emotional unease, isolation, or mental strain made visually coherent",
		],
	},
	pov: {
		positiveImageHints: [
			"direct experiential framing, immediate sensory detail, and first-person-feeling immersion",
		],
	},
	dreamcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"pastel nostalgia, dreamy emptiness, soft blur, emotionally loaded stillness",
		],
	},
	liminal: {
		enforceNoHumans: true,
		positiveImageHints: [
			"transitional architecture, eerie silence, flat artificial light, unsettling normality",
		],
	},
	weirdcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"strange signage, childlike unease, broken spatial logic, internet-born surrealism",
		],
	},
	analog_horror: {
		enforceNoHumans: true,
		positiveImageHints: [
			"degraded analog media texture, surveillance dread, ominous archival atmosphere",
		],
	},
	archive_vhs: {
		enforceNoHumans: true,
		positiveImageHints: [
			"dated documentary texture, recovered recording feel, VHS or broadcast wear, found-footage credibility",
		],
	},
	ps2: {
		enforceNoHumans: true,
		positiveImageHints: [
			"PS2-era nostalgia, low-poly geometry, foggy digital depth, retro game-space emptiness",
		],
	},
	disposable_film: {
		positiveImageHints: [
			"direct flash feel, candid framing, grain, imperfect memory texture, lived-in realism",
		],
	},
	editorial: {
		positiveImageHints: [
			"intentional styling, sculpted light, premium composition, fashion-image precision",
		],
	},
};

const HUMAN_SUBJECT_CLAUSE_PATTERNS = [
	/\b(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
	/\bwith\s+(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
];

const HUMAN_REFERENCE_PATTERNS = [
	/\b(diver|swimmer|person|people|human|figure|figures|man|woman|boy|girl|presenter|host|observer|narrator|crowd|lounging)\b/i,
	/\b(hand|hands|arm|arms|leg|legs|face|eyes?|mouth|shoulder|torso|body|bodies)\b/i,
	/\b(grasping|staring|looking up|looking down|walking|standing|lounging)\b/i,
	/\bconfusion\b/i,
];

const NO_CHARACTER_NEGATIVE_PROMPT =
	"No people, no person, no human figure, no swimmer, no diver, empty scene, architecture or environment as the sole focal point.";

function normalizeConceptText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

function normalizeNarrationText(text?: string | null): string | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;

	return cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();
}

function pickCameraAngle(seed: string): string {
	const value = seed
		.split("")
		.reduce((acc, char) => acc + char.charCodeAt(0), 0);
	return FALLBACK_CAMERA_ANGLES[value % FALLBACK_CAMERA_ANGLES.length]!;
}

function hasAnyKeyword(text: string, keywords: string[]): boolean {
	return keywords.some((keyword) => text.includes(keyword));
}

function hasKeywordRegex(text: string, patterns: RegExp[]): boolean {
	return patterns.some((pattern) => pattern.test(text));
}

function getVisualStyleRule(
	visualStyle?: VideoVisualStyle,
): VisualStyleRule | undefined {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	return VIDEO_VISUAL_STYLE_RULES[normalizedStyle];
}

function shouldEnforceNoCharacterAbsence(
	visualStyle?: VideoVisualStyle,
): boolean {
	return Boolean(getVisualStyleRule(visualStyle)?.enforceNoHumans);
}

function cleanFragment(fragment: string): string {
	return fragment
		.trim()
		.replace(/^[,.;:\s]+/, "")
		.replace(/[.]+$/g, "")
		.replace(/\s{2,}/g, " ");
}

function filterPromptClauses(clauses: string[]): string[] {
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

function dedupeClauses(fragments: (string | null | undefined)[]): string[] {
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

function extractVisualFragments(
	subject: string,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string[] {
	const context = normalizeConceptText(
		[options?.sourcePrompt, subject].filter(Boolean).join(" "),
	);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const fragments: string[] = [];
	const isConstructionContext =
		normalizedStyle === "construction" ||
		hasAnyKeyword(context, styleRule?.contextKeywords ?? []);

	if (
		hasAnyKeyword(context, ["piscine", "pool", "swimming pool", "natation"])
	) {
		fragments.push(
			isConstructionContext
				? "a residential backyard construction site with marked soil, excavation lines, rebar, concrete forms, and a future in-ground pool taking shape"
				: "an empty indoor swimming pool with faded turquoise tiles and stainless steel rails",
		);
	}

	if (hasAnyKeyword(context, ["escalier", "stair", "stairs", "ladder"])) {
		if (
			!isConstructionContext &&
			(normalizedStyle === "dreamcore" ||
				normalizedStyle === "liminal" ||
				normalizedStyle === "weirdcore")
		) {
			fragments.push(
				"an impossible staircase folding back into itself above the waterline",
			);
		}
	}

	if (
		hasKeywordRegex(context, [
			/\bdreamcore\b/i,
			/\bdream\b/i,
			/\breve\b/i,
			/\bonir(?:ique)?\b/i,
			/\boneir(?:ic)?\b/i,
		])
	) {
		fragments.push("dreamcore atmosphere, soft haze, slightly unreal geometry");
	}

	if (
		hasKeywordRegex(context, [
			/\bliminal\b/i,
			/\bempty\b/i,
			/\babandon(?:ed)?\b/i,
			/\bvacant\b/i,
			/\bvide\b/i,
		])
	) {
		fragments.push(
			"liminal emptiness, abandoned leisure-center stillness, echoing silence",
		);
	}

	if (
		hasAnyKeyword(context, [
			"eau",
			"water",
			"immobile",
			"calm",
			"calme",
			"still",
		])
	) {
		fragments.push(
			"mirror-still water with faint reflections and almost no ripple",
		);
	}

	if (
		hasAnyKeyword(context, [
			"lumiere douce",
			"soft light",
			"sunlight",
			"soleil",
			"voile",
			"veiled",
			"diffuse",
		])
	) {
		fragments.push(
			"soft diffused daylight filtering through frosted skylights",
		);
	}

	if (
		hasAnyKeyword(context, ["saturation", "ecrasant", "washed", "bleached"])
	) {
		fragments.push("washed pastel colors and slightly overexposed highlights");
	}

	if (
		hasAnyKeyword(context, ["durable", "lingering", "lasting", "dream lasts"])
	) {
		fragments.push(
			"a suspended sense of time that feels like the dream never ends",
		);
	}

	fragments.push(...(styleRule?.positiveImageHints ?? []));

	if (options?.prohibitHumanPresence) {
		fragments.push(
			"no people, no figure, no swimmer, architecture as the only focus",
		);
	}

	return fragments;
}

function buildNaturalImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string {
	const cameraAngle = pickCameraAngle(subject);
	const cleanedSubject = cleanFragment(subject);
	const baseSubject = character
		? `the recurring central character in a decisive frozen moment tied to ${cleanedSubject}`
		: cleanedSubject;
	const fragments = dedupeClauses([
		`${cameraAngle} of ${baseSubject}`,
		...filterPromptClauses(
			extractVisualFragments(cleanedSubject, {
				sourcePrompt: options?.sourcePrompt,
				visualStyle: options?.visualStyle,
				prohibitHumanPresence: options?.prohibitHumanPresence,
			}),
		),
		...filterPromptClauses(
			splitIntoClauses(extraContext ?? "")
				.filter((clause) => !isMetaPromptClause(clause))
				.map(cleanFragment),
		),
		style,
	]);

	return fragments.join(", ");
}

function sanitizeGeneratedImagePrompt(
	prompt?: string | null,
	options?: {
		visualStyle?: VideoVisualStyle;
		enforceNoCharacter?: boolean;
	},
): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	let clauses = filterPromptClauses(
		splitIntoClauses(cleaned).map(cleanFragment),
	).filter(Boolean);

	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);

	if (styleRule?.negativeImagePatterns?.length) {
		clauses = clauses.filter(
			(clause) =>
				!styleRule.negativeImagePatterns?.some((pattern) =>
					pattern.test(clause),
				),
		);
	}

	if (!options?.enforceNoCharacter) {
		clauses = clauses.filter(
			(clause) =>
				!normalizeConceptText(clause).includes("no people") &&
				!normalizeConceptText(clause).includes("no person") &&
				!normalizeConceptText(clause).includes("no human figure") &&
				!normalizeConceptText(clause).includes("empty scene"),
		);
	}

	if (!clauses.length) return null;

	return dedupeClauses(clauses).join(", ");
}

function sanitizeGeneratedVideoPrompt(prompt?: string | null): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	return cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();
}

function isPromptTooThin(prompt: string): boolean {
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

function isPromptGenericPlaceholder(prompt: string): boolean {
	const normalized = prompt.trim();
	if (!normalized) return true;

	return GENERIC_PLACEHOLDER_PATTERNS.some((pattern) =>
		pattern.test(normalized),
	);
}

function containsHumanReference(text?: string | null): boolean {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return false;

	return HUMAN_REFERENCE_PATTERNS.some((pattern) => pattern.test(cleaned));
}

function isMetaPromptClause(clause: string): boolean {
	return META_PROMPT_CLAUSE_PATTERNS.some((pattern) => pattern.test(clause));
}

function splitIntoClauses(text: string): string[] {
	return text
		.split(/[,.;\n]+/)
		.map((clause) => clause.trim())
		.filter(Boolean);
}

function removeHumanClauses(text?: string | null): string {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return "";

	return splitIntoClauses(cleaned)
		.filter((clause) => !containsHumanReference(clause))
		.filter((clause) => !isMetaPromptClause(clause))
		.join(", ");
}

function buildDetailedImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		prohibitHumanPresence?: boolean;
		visualStyle?: VideoVisualStyle;
	},
): string {
	return buildNaturalImagePrompt(
		subject,
		style,
		character,
		extraContext,
		options,
	);
}

function isHistoricalTopic(text: string): boolean {
	const normalized = text.toLowerCase();

	return (
		/\b\d{3,4}\b/.test(normalized) ||
		[
			"empire",
			"rome",
			"romain",
			"romaine",
			"histor",
			"antiqu",
			"moyen age",
			"médiév",
			"medieval",
			"roi",
			"reine",
			"empereur",
			"révolution",
			"revolution",
			"guerre",
			"napoleon",
			"samurai",
			"barbares",
			"odoacre",
			"augustule",
		].some((keyword) => normalized.includes(keyword))
	);
}

function inferHistoricalAnchor(text: string): string | null {
	const normalized = text.toLowerCase();

	if (
		normalized.includes("rome") ||
		normalized.includes("romain") ||
		normalized.includes("romaine") ||
		normalized.includes("odoacre") ||
		normalized.includes("augustule")
	) {
		return "Use historically grounded late Roman Empire details: Roman frontier forts, legionaries, imperial standards, senate halls, marble forums, Mediterranean stone architecture, period-appropriate clothing and armor. Avoid fantasy mega-walls, desert canyons, medieval cloaks, and pseudo-biblical robes.";
	}

	if (isHistoricalTopic(text)) {
		return "Use historically grounded architecture, clothing, props, and atmosphere appropriate to the exact era. Avoid fantasy imagery and anachronistic styling.";
	}

	return null;
}

function buildCharacterConstraint(
	character: VideoCharacter | undefined,
): string | null {
	if (!character || character === "none") return null;

	const description = CHARACTER_DESCRIPTION[character];
	if (!description) return null;

	return `The central visible figure must be ${description}. Keep the same identity, body design, face or skull structure, outfit, color palette, and silhouette clearly recognizable in every frame. Do not introduce unexplained visual changes between scenes.`;
}

function buildHistoricalCharacterConstraint(
	text: string,
	character: VideoCharacter | undefined,
): string | null {
	if (!character || character === "none") return null;
	if (!MODERN_CHARACTERS.has(character)) return null;
	if (!isHistoricalTopic(text)) return null;

	return "Place the modern character in the foreground as a present-day observer or narrator, face visible, while the historical event appears as a reconstruction behind them. Do not dress the modern character as an ancient person.";
}

function enrichImagePrompt(
	prompt: string,
	options?: {
		character?: VideoCharacter;
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
	},
): string {
	const contextText = [options?.sourcePrompt, prompt].filter(Boolean).join(" ");
	const characterConstraint = buildCharacterConstraint(options?.character);
	const historicalCharacterConstraint = buildHistoricalCharacterConstraint(
		contextText,
		options?.character,
	);
	const historicalAnchor = inferHistoricalAnchor(contextText);

	return [
		prompt,
		characterConstraint,
		historicalCharacterConstraint,
		historicalAnchor,
	]
		.filter(Boolean)
		.join(" ");
}

function sanitizeNoCharacterPrompt(prompt: string): string {
	let sanitized = prompt;

	for (const pattern of HUMAN_SUBJECT_CLAUSE_PATTERNS) {
		sanitized = sanitized.replace(
			pattern,
			"an empty scene with no human presence",
		);
	}

	sanitized = sanitized
		.replace(/\s+,/g, ",")
		.replace(/,\s*,+/g, ", ")
		.replace(/\s{2,}/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.trim();

	if (normalizeConceptText(sanitized).includes("no people")) {
		return sanitized;
	}

	return `${sanitized} ${NO_CHARACTER_NEGATIVE_PROMPT}`.trim();
}

function buildNoCharacterSubject(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		sourcePrompt?: string | null;
	},
): string {
	const candidates = [
		removeHumanClauses(scene.narration),
		removeHumanClauses(options?.sourcePrompt),
		removeHumanClauses(scene.imagePrompt),
	].filter((candidate) => candidate.split(/\s+/).length >= 5);

	return (
		candidates[0] ??
		"an empty architectural environment with surreal depth and no human presence"
	);
}

function buildNoCharacterImagePrompt(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const style = resolveStyleString(options);
	const subject = buildNoCharacterSubject(scene, {
		sourcePrompt: options?.sourcePrompt,
	});
	const originalImagePrompt = cleanPrompt(scene.imagePrompt);
	const preservedContext =
		originalImagePrompt &&
		!isPromptGenericPlaceholder(originalImagePrompt) &&
		!isPromptTooThin(originalImagePrompt)
			? removeHumanClauses(originalImagePrompt)
			: "";
	const historicalAnchor = inferHistoricalAnchor(
		[options?.sourcePrompt, scene.narration].filter(Boolean).join(" "),
	);
	const extraContext = [
		preservedContext && preservedContext !== subject ? preservedContext : null,
		historicalAnchor,
	]
		.filter(Boolean)
		.join(" ");

	return buildDetailedImagePrompt(subject, style, null, extraContext, {
		sourcePrompt: options?.sourcePrompt,
		visualStyle: options?.visualStyle,
		prohibitHumanPresence: true,
	});
}

function resolveStyleString(options?: {
	template?: VideoTemplate;
	visualStyle?: VideoVisualStyle;
	style?: string | null;
}): string {
	const explicitStyle = cleanPrompt(options?.style);
	if (explicitStyle) return explicitStyle;

	const parts = [
		options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null,
		VIDEO_VISUAL_STYLE_STYLES[normalizeVideoVisualStyle(options?.visualStyle)],
	].filter(Boolean);

	return parts.join(", ") || DEFAULT_IMAGE_STYLE;
}

function buildFallbackImagePrompt(
	narration?: string | null,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const subject =
		cleanPrompt(narration) ??
		cleanPrompt(options?.sourcePrompt) ??
		"the central subject";
	const style = resolveStyleString(options);
	const character =
		options?.character && options.character !== "none"
			? CHARACTER_DESCRIPTION[options.character]
			: null;
	const extraContext = inferHistoricalAnchor(
		[options?.sourcePrompt, narration].filter(Boolean).join(" "),
	);

	return buildDetailedImagePrompt(subject, style, character, extraContext, {
		sourcePrompt: options?.sourcePrompt,
		visualStyle: options?.visualStyle,
		prohibitHumanPresence:
			options?.character === "none" &&
			shouldEnforceNoCharacterAbsence(options?.visualStyle),
	});
}

export function resolveImagePrompt(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const enforceNoCharacter =
		options?.character === "none" &&
		shouldEnforceNoCharacterAbsence(options?.visualStyle);
	const cleanedPrompt = sanitizeGeneratedImagePrompt(scene.imagePrompt, {
		visualStyle: options?.visualStyle,
		enforceNoCharacter,
	});

	if (!cleanedPrompt) {
		const fallbackPrompt = buildFallbackImagePrompt(scene.narration, options);
		return enforceNoCharacter
			? sanitizeNoCharacterPrompt(fallbackPrompt)
			: fallbackPrompt;
	}

	if (enforceNoCharacter && containsHumanReference(cleanedPrompt)) {
		return buildNoCharacterImagePrompt(scene, options);
	}

	if (
		isPromptTooThin(cleanedPrompt) ||
		isPromptGenericPlaceholder(cleanedPrompt)
	) {
		const style = resolveStyleString(options);
		const character =
			options?.character && options.character !== "none"
				? CHARACTER_DESCRIPTION[options.character]
				: null;
		const narration =
			cleanPrompt(scene.narration) ??
			cleanPrompt(options?.sourcePrompt) ??
			cleanedPrompt;
		const extraContext = inferHistoricalAnchor(
			[options?.sourcePrompt, narration].filter(Boolean).join(" "),
		);

		const detailedPrompt = buildDetailedImagePrompt(
			narration,
			style,
			character,
			extraContext,
			{
				sourcePrompt: options?.sourcePrompt,
				visualStyle: options?.visualStyle,
				prohibitHumanPresence: enforceNoCharacter,
			},
		);
		return enforceNoCharacter
			? sanitizeNoCharacterPrompt(detailedPrompt)
			: detailedPrompt;
	}

	const enrichedPrompt = enrichImagePrompt(cleanedPrompt, options);
	return enforceNoCharacter
		? sanitizeNoCharacterPrompt(enrichedPrompt)
		: enrichedPrompt;
}

export function resolveVideoPrompt(
	scene: Pick<ScenePromptInput, "videoPrompt">,
	options?: {
		visualStyle?: VideoVisualStyle;
	},
): string {
	return (
		sanitizeGeneratedVideoPrompt(scene.videoPrompt) ??
		DEFAULT_VIDEO_PROMPTS[normalizeVideoVisualStyle(options?.visualStyle)]
	);
}
