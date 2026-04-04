import { randomUUID } from "node:crypto";
import type {
	DecomposedScene,
	SceneCountOption,
	VideoCharacter,
	VideoLanguage,
	VideoTemplate,
} from "@framly/shared";
import type OpenAI from "openai";
import { isFakeMode } from "./fakeMode";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

const TEMPLATE_STYLE: Record<VideoTemplate, string> = {
	educatif:
		"3D cartoon style, vibrant saturated colors, Pixar-like rendering, expressive characters, clean bold shapes",
	cinema:
		"photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
	anime:
		"Japanese anime illustration, clean ink outlines, cel-shaded, dynamic speed lines, expressive emotion",
};

const LANGUAGE_INSTRUCTION: Record<VideoLanguage, string> = {
	fr: "Write the narration in French. Write image prompts in English.",
	en: "Write both narration and image prompts in English.",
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

const CAMERA_ANGLES = [
	"extreme close-up on face, eyes sharp",
	"low-angle shot looking up, dramatic sky behind",
	"Dutch tilt angle, sense of unease",
	"over-the-shoulder shot, depth in background",
	"wide establishing shot, tiny figure in vast landscape",
	"bird's-eye view looking straight down",
	"medium shot at eye level, intense gaze at camera",
	"silhouette against bright background, rim lighting",
];

export async function decomposePrompt(
	prompt: string,
	template: VideoTemplate,
	sceneCount: SceneCountOption,
	language: VideoLanguage,
	character: VideoCharacter,
	openai: OpenAI,
	fakeData?: string,
): Promise<DecomposeResult> {
	const style = TEMPLATE_STYLE[template];
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const characterDesc = CHARACTER_DESCRIPTION[character];

	const characterInstruction = characterDesc
		? `CENTRAL CHARACTER: Every scene must feature "${characterDesc}" as the main subject. The character must be doing something active and relevant to the scene — never just standing still. Use varied poses: pointing, gesturing, reacting with surprise, running, fighting, examining something closely, etc.`
		: "Each scene should have a strong visual subject relevant to the content — an object, environment, crowd, or concept made visual.";

	const cameraExamples = CAMERA_ANGLES.slice(0, 4).join(" / ");

	const systemPrompt = `You are an expert vertical short-form video director (9:16 format). Decompose the user's topic into exactly ${sceneCount} dynamic, visually distinct scenes.

VISUAL STYLE: ${style}
${langInstruction}

${characterInstruction}

IMAGE PROMPT RULES (critical — follow exactly):
- Each imagePrompt must be 2-3 sentences describing a SINGLE frozen frame
- Start with the camera angle and framing (e.g.: ${cameraExamples})
- Describe the main subject in vivid physical action — use strong action verbs (slams, points, leaps, clutches, stares, etc.)
- Include dramatic lighting (golden hour, harsh spotlight, neon glow, candlelight, lightning flash, etc.)
- End with the style: "${style}"
- Vertical 9:16 composition, portrait orientation
- NEVER describe motion, animation, or video — only a still image
- Each scene must have a visually DIFFERENT camera angle and lighting mood

Return a JSON object with a "scenes" array. Each scene:
- "order": integer starting at 1
- "narration": spoken narration that fits the chosen duration when read aloud naturally
- "imagePrompt": vivid still-frame image description following the rules above
- "duration": 5, 7, or 10 (seconds, choose based on narration length)

NARRATION CALIBRATION RULES:
- 5 seconds: one very short spoken beat, roughly 8-12 words
- 7 seconds: one short sentence, roughly 12-18 words
- 10 seconds: one or two compact spoken beats, roughly 18-26 words
- Avoid filler, long clauses, and written-style phrasing
- Optimize for TikTok, Reels, and Shorts: fast, clear, punchy, easy to say aloud

Return ONLY valid JSON, no markdown.`;

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1500));
		const scenes: DecomposedScene[] = Array.from(
			{ length: sceneCount },
			(_, i) => ({
				id: randomUUID(),
				order: i + 1,
				narration: `Scène ${i + 1} — narration fictive pour "${prompt}".`,
				imagePrompt: `Scene ${i + 1}: dramatic wide shot, ${prompt}, ${style}, vertical 9:16.`,
				duration: 5 as const,
			}),
		);
		return { scenes };
	}

	const response = await openai.chat.completions.create({
		model: "gpt-4o-mini",
		temperature: 0.85,
		response_format: { type: "json_object" },
		messages: [
			{ role: "system", content: systemPrompt },
			{ role: "user", content: prompt },
		],
	});

	const raw = response.choices[0]?.message?.content;
	if (!raw) return { scenes: [], userError: "Aucune réponse générée." };

	let parsed: { scenes: Omit<DecomposedScene, "id">[] };
	try {
		parsed = JSON.parse(raw);
	} catch {
		return { scenes: [], userError: "Réponse invalide du modèle." };
	}

	if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
		return {
			scenes: [],
			userError: "Impossible de décomposer ce sujet en scènes.",
		};
	}

	const scenes: DecomposedScene[] = parsed.scenes.map((s) => ({
		id: randomUUID(),
		order: s.order,
		narration: s.narration,
		imagePrompt: s.imagePrompt,
		duration: s.duration ?? 5,
	}));

	return { scenes };
}
