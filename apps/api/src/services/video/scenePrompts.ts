import {
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoCharacter,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";

interface ScenePromptInput {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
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

const HUMAN_SUBJECT_CLAUSE_PATTERNS = [
	/\b(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
	/\bwith\s+(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
];

const NO_CHARACTER_NEGATIVE_PROMPT =
	"No people, no person, no human figure, no swimmer, no diver, empty scene, architecture or environment as the sole focal point.";

function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

function pickCameraAngle(seed: string): string {
	const value = seed
		.split("")
		.reduce((acc, char) => acc + char.charCodeAt(0), 0);
	return FALLBACK_CAMERA_ANGLES[value % FALLBACK_CAMERA_ANGLES.length]!;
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

function buildDetailedImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
): string {
	const cameraAngle = pickCameraAngle(subject);

	return [
		`${cameraAngle}, vertical 9:16 keyframe.`,
		character
			? `Main subject: ${character}, clearly recognizable, large in frame, and positioned for a clean mobile read.`
			: "Main subject is clearly isolated, large in frame, and easy to read instantly.",
		`Single decisive visual moment showing: ${subject}.`,
		"Environment must visibly reflect the narration with era-appropriate setting, architecture, props, and secondary figures.",
		"Keep one dominant focal point, readable silhouette, and enough negative space for captions.",
		extraContext ?? "",
		"Include layered depth, readable background action, and lighting that reinforces the emotional stakes without cluttering the frame.",
		style,
	]
		.filter(Boolean)
		.join(" ");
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

function buildCharacterConstraint(character: VideoCharacter | undefined): string | null {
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
	},
): string {
	const contextText = [options?.sourcePrompt, prompt].filter(Boolean).join(" ");
	const characterConstraint = buildCharacterConstraint(options?.character);
	const historicalCharacterConstraint = buildHistoricalCharacterConstraint(
		contextText,
		options?.character,
	);
	const historicalAnchor = inferHistoricalAnchor(contextText);

	return [prompt, characterConstraint, historicalCharacterConstraint, historicalAnchor]
		.filter(Boolean)
		.join(" ");
}

function sanitizeNoCharacterPrompt(prompt: string): string {
	let sanitized = prompt;

	for (const pattern of HUMAN_SUBJECT_CLAUSE_PATTERNS) {
		sanitized = sanitized.replace(pattern, "an empty scene with no human presence");
	}

	sanitized = sanitized
		.replace(/\s+,/g, ",")
		.replace(/,\s*,+/g, ", ")
		.replace(/\s{2,}/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.trim();

	return `${sanitized} ${NO_CHARACTER_NEGATIVE_PROMPT}`.trim();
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
		VIDEO_VISUAL_STYLE_STYLES[options?.visualStyle ?? "readable"],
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

	return buildDetailedImagePrompt(subject, style, character, extraContext);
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
	const enforceNoCharacter = options?.character === "none";
	const cleanedPrompt = cleanPrompt(scene.imagePrompt);

	if (!cleanedPrompt) {
		const fallbackPrompt = buildFallbackImagePrompt(scene.narration, options);
		return enforceNoCharacter
			? sanitizeNoCharacterPrompt(fallbackPrompt)
			: fallbackPrompt;
	}

	if (isPromptTooThin(cleanedPrompt) || isPromptGenericPlaceholder(cleanedPrompt)) {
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
		cleanPrompt(scene.videoPrompt) ??
		DEFAULT_VIDEO_PROMPTS[options?.visualStyle ?? "readable"]
	);
}
