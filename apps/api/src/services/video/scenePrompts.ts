import type { VideoCharacter, VideoTemplate } from "@framly/shared";

interface ScenePromptInput {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

const TEMPLATE_STYLE: Record<VideoTemplate, string> = {
	educatif:
		"3D cartoon style, vibrant saturated colors, Pixar-like rendering, expressive characters, clean bold shapes",
	cinema:
		"photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
	anime:
		"Japanese anime illustration, clean ink outlines, cel-shaded, dynamic speed lines, expressive emotion",
};

const CHARACTER_DESCRIPTION: Record<VideoCharacter, string | null> = {
	none: null,
	everyman:
		"a young modern man in casual clothes (dark hoodie, jeans, sneakers), relatable and expressive face",
	skeleton:
		"an animated human skeleton with glowing amber eyes, dramatic and slightly comedic, bones clearly visible",
	napoleon:
		"Napoleon Bonaparte in his iconic dark military uniform with gold epaulettes, bicorne hat, intense determined gaze",
	samurai:
		"a feudal Japanese samurai in ornate red-and-black lacquered armor, kabuto helmet, katana in hand",
	scientist:
		"a brilliant scientist in a white lab coat, safety goggles pushed up on forehead, wild hair, energetic expression",
	astronaut:
		"an astronaut in a sleek white spacesuit with a gold visor, floating weightlessly, Earth reflected in the helmet",
	knight:
		"a medieval knight in full polished plate armor, surcoat over chainmail, battle-worn but noble bearing",
};

const DEFAULT_IMAGE_STYLE =
	"cinematic vertical 9:16 composition, dramatic lighting, detailed subject";

const DEFAULT_VIDEO_PROMPT =
	"Slow dramatic push in toward subject, smooth motion, subject reacts subtly";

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
): string {
	const cameraAngle = pickCameraAngle(subject);

	return [
		`${cameraAngle}, vertical 9:16 keyframe.`,
		character
			? `Main subject: ${character}, clearly recognizable and placed at the center of the frame.`
			: "Main subject is clearly isolated in the foreground.",
		`Frozen dramatic moment showing: ${subject}.`,
		"Environment must visibly reflect the narration with era-appropriate setting, architecture, props, and secondary figures.",
		"Include layered depth, readable background action, and cinematic lighting that reinforces the emotional stakes.",
		style,
	].join(" ");
}

function buildFallbackImagePrompt(
	narration?: string | null,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		style?: string | null;
	},
): string {
	const subject = cleanPrompt(narration) ?? "the central subject";
	const style =
		cleanPrompt(options?.style) ??
		(options?.template ? TEMPLATE_STYLE[options.template] : null) ??
		DEFAULT_IMAGE_STYLE;
	const character =
		options?.character && options.character !== "none"
			? CHARACTER_DESCRIPTION[options.character]
			: null;

	return buildDetailedImagePrompt(subject, style, character);
}

export function resolveImagePrompt(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		style?: string | null;
	},
): string {
	const cleanedPrompt = cleanPrompt(scene.imagePrompt);

	if (!cleanedPrompt) {
		return buildFallbackImagePrompt(scene.narration, options);
	}

	if (isPromptTooThin(cleanedPrompt)) {
		const style =
			cleanPrompt(options?.style) ??
			(options?.template ? TEMPLATE_STYLE[options.template] : null) ??
			DEFAULT_IMAGE_STYLE;
		const character =
			options?.character && options.character !== "none"
				? CHARACTER_DESCRIPTION[options.character]
				: null;
		const narration = cleanPrompt(scene.narration) ?? cleanedPrompt;

		return buildDetailedImagePrompt(narration, style, character);
	}

	return cleanedPrompt;
}

export function resolveVideoPrompt(
	scene: Pick<ScenePromptInput, "videoPrompt">,
): string {
	return cleanPrompt(scene.videoPrompt) ?? DEFAULT_VIDEO_PROMPT;
}
