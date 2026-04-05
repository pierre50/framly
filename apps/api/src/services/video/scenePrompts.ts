import {
	VIDEO_TEMPLATE_STYLES,
	type VideoCharacter,
	type VideoTemplate,
} from "@framly/shared";

interface ScenePromptInput {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

const CHARACTER_DESCRIPTION: Record<VideoCharacter, string | null> = {
	none: null,
	everyman:
		"a young modern male presenter, 25 to 35 years old, short dark hair, light stubble, expressive eyebrows, confident but relatable expression, wearing a dark charcoal hoodie under a clean fitted jacket, contemporary casual look, clearly readable silhouette",
	skeleton:
		"an original stylized skeleton host, ivory bone structure, elongated skull, glowing cyan eyes, subtle grin, elegant dark green double-breasted blazer over a cream turtleneck, charismatic newsroom presence, non-horror look, clean recognizable silhouette",
	napoleon:
		"Napoleon Bonaparte, compact silhouette, iconic dark military uniform with gold epaulettes, bicorne hat, pale face, sharp determined gaze, one hand poised near the coat, historically grounded and instantly recognizable",
	samurai:
		"a feudal Japanese samurai, athletic build, ornate red-and-black lacquered armor, imposing kabuto helmet, stern focused posture, katana at the ready, historically grounded materials and silhouette",
	scientist:
		"a brilliant eccentric scientist, mid-30s to 40s, expressive face, slightly messy dark hair, white lab coat over practical clothes, safety goggles pushed up on the forehead, energetic posture, clever and curious vibe, clear silhouette",
	astronaut:
		"an astronaut in a sleek white EVA spacesuit with black joint details and a gold visor, clean futuristic silhouette, calm heroic body language, subtle reflections visible in the helmet, premium cinematic look",
	knight:
		"a medieval knight in polished plate armor with a dark surcoat over chainmail, noble upright bearing, battle-worn details, helmet removed or face visible when possible, strong heroic silhouette",
};

const MODERN_CHARACTERS = new Set<VideoCharacter>([
	"everyman",
	"scientist",
	"astronaut",
]);

const DEFAULT_IMAGE_STYLE =
	"vertical 9:16 frame, instantly readable mobile composition, dominant foreground subject, strong contrast, clean background separation";

const DEFAULT_VIDEO_PROMPT =
	"Subtle cinematic camera move around the main subject, gentle push in with slight parallax, one clear readable action or reaction, cloth, hair, particles, or environmental elements moving naturally, preserve the subject identity and composition";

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

	return `The central visible figure must be ${description}. Keep the face, outfit, and silhouette clearly recognizable in frame.`;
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

function buildFallbackImagePrompt(
	narration?: string | null,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const subject = cleanPrompt(narration) ?? "the central subject";
	const style =
		cleanPrompt(options?.style) ??
		(options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null) ??
		DEFAULT_IMAGE_STYLE;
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
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const cleanedPrompt = cleanPrompt(scene.imagePrompt);

	if (!cleanedPrompt) {
		return buildFallbackImagePrompt(scene.narration, options);
	}

	if (isPromptTooThin(cleanedPrompt)) {
		const style =
			cleanPrompt(options?.style) ??
			(options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null) ??
			DEFAULT_IMAGE_STYLE;
		const character =
			options?.character && options.character !== "none"
				? CHARACTER_DESCRIPTION[options.character]
				: null;
		const narration = cleanPrompt(scene.narration) ?? cleanedPrompt;
		const extraContext = inferHistoricalAnchor(
			[options?.sourcePrompt, narration].filter(Boolean).join(" "),
		);

		return buildDetailedImagePrompt(
			narration,
			style,
			character,
			extraContext,
		);
	}

	return enrichImagePrompt(cleanedPrompt, options);
}

export function resolveVideoPrompt(
	scene: Pick<ScenePromptInput, "videoPrompt">,
): string {
	return cleanPrompt(scene.videoPrompt) ?? DEFAULT_VIDEO_PROMPT;
}
