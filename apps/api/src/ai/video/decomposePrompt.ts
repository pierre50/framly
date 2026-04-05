import { randomUUID } from "node:crypto";
import type {
	DecomposedScene,
	SceneCountOption,
	VideoCharacter,
	VideoLanguage,
	VideoTemplate,
	VideoTone,
} from "@framly/shared";
import type OpenAI from "openai";
import { isFakeMode } from "./fakeMode";
import { resolveImagePrompt, resolveVideoPrompt } from "../../services/video/scenePrompts";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

interface ParsedScene {
	order?: number;
	narration?: string;
	imagePrompt?: string;
	videoPrompt?: string;
	duration?: number;
}

interface ParsedDecomposeResponse {
	scenes?: ParsedScene[];
}

const TONE_INSTRUCTION: Record<VideoTone, string> = {
	humor: `
TONE: HUMOR

- Absurd, ironic, modern references allowed
- Humor must be grounded in reality or relatable situations
- No random nonsense: joke = setup + logic + twist
- Keep strong, concrete details even in jokes
`,

	serious: `
TONE: SERIOUS

- Educational, factual, clear
- No jokes, no irony
- No modern references
- Focus on cause → mechanism → consequence
- Each scene must deliver real information
`,

	dramatic: `
TONE: DRAMATIC

- Cinematic, intense, emotional
- No comedy, no irony
- No modern references
- Emphasize tension, collapse, stakes
- Use concrete situations, not abstract statements
`,
};

const GLOBAL_NARRATION_RULES = `
GLOBAL NARRATION RULES (CRITICAL):

- Every scene MUST contain at least ONE concrete element:
  (specific example, number, group, mechanism, or visible consequence)

- Avoid vague statements like:
  "tout s'effondre", "devient fragile", "situation critique"

- Replace vague with:
  WHO → WHAT → CONSEQUENCE

- Each scene must teach OR show something tangible

- Even in humor:
  → the joke must be based on something real or relatable
  → not random absurdity without substance

BAD:
"Rome devient faible"

GOOD:
"Les frontières s'étendent sur des milliers de kilomètres. L'armée ne suffit plus. Les invasions passent."
`;

const TEMPLATE_STYLE: Record<VideoTemplate, string> = {
	educatif:
		"3D cartoon style, vibrant saturated colors, Pixar-like rendering, expressive characters, clean bold shapes",
	cinema:
		"photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
	anime:
		"Japanese anime illustration, clean ink outlines, cel-shaded, dynamic speed lines, expressive emotion",
};

const LANGUAGE_INSTRUCTION: Record<VideoLanguage, string> = {
	fr: "Write the narration in French. Write image prompts and video prompts in English.",
	en: "Write narration, image prompts, and video prompts in English.",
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

const MODERN_CHARACTERS = new Set<VideoCharacter>(["everyman", "scientist", "astronaut"]);

const CAMERA_ANGLES = [
	"extreme close-up on face, eyes sharp",
	"low-angle shot looking up, dramatic sky behind",
	"Dutch tilt angle, sense of unease",
	"over-the-shoulder shot, depth in background",
];

function isHistoricalTopic(prompt: string): boolean {
	const normalized = prompt.toLowerCase();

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
			"après j.-c",
			"avant j.-c",
			"after christ",
			"bc",
			"ad",
		].some((keyword) => normalized.includes(keyword))
	);
}

function buildCharacterInstruction(
	prompt: string,
	character: VideoCharacter,
	characterDesc: string | null,
	tone: VideoTone,
): string {
	if (!characterDesc) {
		return "Each scene must have a strong visual subject.";
	}

	const historicalTopic = isHistoricalTopic(prompt);
	const modernCharacter = MODERN_CHARACTERS.has(character);
	const groundedTone = tone === "serious" || tone === "dramatic";

	if (historicalTopic && groundedTone && modernCharacter) {
		return `CENTRAL CHARACTER: "${characterDesc}" must stay visually consistent in every scene, but must NOT appear as a literal person inside the historical event. Use them as a present-day narrator or observer in the foreground, while the historical world appears through maps, visions, murals, reflections, miniatures, projections, or reconstructed tableaux behind them.`;
	}

	return `CENTRAL CHARACTER: "${characterDesc}" must be active in every scene and remain visually consistent from scene to scene. Keep the same identity, outfit, and silhouette unless the script explicitly requires a change.`;
}

const NARRATION_FEW_SHOT = `
EXAMPLES OF GOOD NARRATIONS — study the structure, not just the tone:

Structure: SETUP → SUBVERTED EXPECTATION
"Il s'attendait à des acclamations. Il a eu un gars avec un ring light et un croissant."

Structure: LISTE QUI ESCALADE
"Une trottinette. Un loyer à 1800 euros. Un appartement minuscule. Il repart conquérir l'Italie."

Structure: CHIFFRE CONCRET → RÉACTION
"1800 euros. 20 mètres carrés. Pas de fenêtre. Il comprend."

Structure: CONSTAT BRUTAL
"Il a conquis l'Europe. Il ne survivra pas au périph."
`;

const VIDEO_PROMPT_FEW_SHOT = `
VIDEO PROMPT EXAMPLES:

High energy:
- "Fast handheld zoom in, subject stumbles backward"
- "Whip pan right, chaos fills frame"

Emotional:
- "Slow push in, subject stares unblinking"
- "Slow dolly back revealing emptiness"

Punchline:
- "Static shot, subject turns away"
- "Slow zoom out revealing absurd context"
`;

export async function decomposePrompt(
	prompt: string,
	template: VideoTemplate,
	sceneCount: SceneCountOption,
	language: VideoLanguage,
	character: VideoCharacter,
	tone: VideoTone,
	openai: OpenAI,
	fakeData?: string,
): Promise<DecomposeResult> {
	const style = TEMPLATE_STYLE[template];
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const characterDesc = CHARACTER_DESCRIPTION[character];
	const toneInstruction = TONE_INSTRUCTION[tone];
	const characterInstruction = buildCharacterInstruction(
		prompt,
		character,
		characterDesc,
		tone,
	);

	const cameraExamples = CAMERA_ANGLES.join(" / ");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${characterInstruction}

---

STEP 1 — NARRATIVE ARC:
- If there is 1 scene: make it a strong hook with an immediate payoff
- If there are 2 scenes: Scene 1 = hook, Scene 2 = payoff
- If there are 3 or more scenes: Scene 1 = hook, middle = escalation, last = conclusion or punchline

---

STEP 2 — NARRATION:
${NARRATION_FEW_SHOT}

${GLOBAL_NARRATION_RULES}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable

STRUCTURE:
CAUSE → MECHANISM → CONSEQUENCE

NARRATION LENGTH:
- 5s ≈ 22–28 words
- 7s ≈ 35–45 words
- 10s ≈ 45–60 words

If tone is serious or dramatic:
- No modern references
- Stay grounded

---

STEP 3 — IMAGE PROMPTS:
- Write 1 rich prompt of 45 to 80 words
- Start with camera angle (${cameraExamples})
- Describe:
  1. the main subject
  2. the visible action
  3. the environment / era / architecture
  4. 2 or 3 concrete background details
  5. lighting and emotional atmosphere
- Use strong visual nouns and verbs, not generic summaries
- If a central character exists, make them clearly visible and identifiable in the frame
- For historical topics with a modern character, keep the modern character outside the historical action itself
- End EXACTLY with: "${style}"
- Vertical 9:16
- This is a still image prompt, so describe a frozen instant, not camera motion

---

STEP 4 — VIDEO PROMPTS:
${VIDEO_PROMPT_FEW_SHOT}

- Match scene energy
- Describe a specific camera move tied to the scene action
- Mention what the subject does during the shot
- Max 24 words

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, imagePrompt, videoPrompt, duration
- imagePrompt must be substantially more detailed than the narration
- Avoid repeating the same wording across scenes

Return JSON with ${sceneCount} scenes.`;

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1000));
		return {
			scenes: Array.from({ length: sceneCount }, (_, i) => ({
				id: randomUUID(),
				order: i + 1,
				narration: `Scène ${i + 1}`,
				imagePrompt: `Scene ${i + 1}, ${style}`,
				videoPrompt: "Slow push in",
				duration: 7 as const,
			})),
		};
	}

	const response = await openai.chat.completions.create({
		model: "gpt-4o",
		temperature: 0.9,
		response_format: { type: "json_object" },
		messages: [
			{ role: "system", content: systemPrompt },
			{
				role: "user",
				content: `Prompt: ${prompt}`,
			},
		],
	});

	const raw = response.choices[0]?.message?.content;
	if (!raw) return { scenes: [], userError: "No response" };

	let parsed: ParsedDecomposeResponse;
	try {
		parsed = JSON.parse(raw) as ParsedDecomposeResponse;
	} catch {
		return { scenes: [], userError: "Invalid JSON" };
	}

	const scenes: DecomposedScene[] = (parsed.scenes || []).map((s, index) => {
		const narration = s.narration?.trim() || "";
		const order = typeof s.order === "number" ? s.order : index + 1;
		const duration: 5 | 7 | 10 =
			s.duration === 5 || s.duration === 7 || s.duration === 10
				? s.duration
				: 7;

		return {
			id: randomUUID(),
			order,
			narration,
			imagePrompt: resolveImagePrompt(
				{
					narration,
					imagePrompt: s.imagePrompt,
				},
				{ style, character },
			),
			videoPrompt: resolveVideoPrompt({
				videoPrompt: s.videoPrompt,
			}),
			duration,
		};
	});

	return { scenes };
}
