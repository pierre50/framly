import { randomUUID } from "node:crypto";
import {
	VIDEO_TEMPLATE_STYLES,
	type DecomposedScene,
	type SceneCountOption,
	type TargetDurationOption,
	type VideoCharacter,
	type VideoLanguage,
	type VideoTemplate,
	type VideoTone,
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

interface PlannedScene {
	order: number;
	duration: 5 | 7 | 10;
	goal: string;
}

interface ParsedPlanScene {
	order?: number;
	duration?: number;
	goal?: string;
}

interface ParsedPlanResponse {
	sceneCount?: number;
	scenes?: ParsedPlanScene[];
}

interface FakeSceneContent {
	narration: string;
	imagePrompt: string;
	videoPrompt: string;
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

- For serious or dramatic historical topics:
  every scene must contain at least TWO factual anchors
  (named group, institution, place, date, mechanism, or consequence)

- Avoid vague statements like:
  "tout s'effondre", "devient fragile", "situation critique"

- Replace vague with:
  WHO → WHAT → CONSEQUENCE

- Each scene must teach OR show something tangible

- Prefer precise, visual facts over summary language:
  "frontières trop longues, légions dispersées, impôts lourds, Odoacre dépose Romulus Augustule"
  instead of
  "l'empire décline", "la décadence s'installe"

- Even in humor:
  → the joke must be based on something real or relatable
  → not random absurdity without substance

BAD:
"Rome devient faible"

GOOD:
"Les frontières s'étendent sur des milliers de kilomètres. L'armée ne suffit plus. Les invasions passent."
`;

const LANGUAGE_INSTRUCTION: Record<VideoLanguage, string> = {
	fr: "Write the narration in French. Write image prompts and video prompts in English.",
	en: "Write narration, image prompts, and video prompts in English.",
};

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

function resolveScenePlan(
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
): PlannedScene[] {
	const presetDurations: Record<TargetDurationOption, Array<5 | 7 | 10>> = {
		15: [5, 5, 5],
		30: [5, 5, 7, 7, 5],
		45: [5, 7, 10, 7, 10, 5],
		60: [5, 7, 10, 10, 10, 10, 7],
	};

	const goalSets: Record<number, string[]> = {
		1: ["Single decisive beat"],
		2: ["Hook", "Conclusion"],
		3: ["Hook", "Cause", "Conclusion"],
		4: ["Hook", "Setup", "Escalation", "Conclusion"],
		5: ["Hook", "Setup", "Escalation", "Climax", "Conclusion"],
		6: ["Hook", "Setup", "Escalation 1", "Escalation 2", "Climax", "Conclusion"],
		7: [
			"Hook",
			"Setup",
			"Escalation 1",
			"Escalation 2",
			"Escalation 3",
			"Climax",
			"Conclusion",
		],
	};

	const fallbackCount = sceneCount ?? 4;
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from({ length: fallbackCount }, (_, index) =>
			(index === 0 || index === fallbackCount - 1 ? 5 : 7) as 5 | 7 | 10,
		);

	const goals = goalSets[durations.length] ?? goalSets[4]!;

	return durations.map((duration, index) => ({
		order: index + 1,
		duration,
		goal: goals[index] ?? `Scene ${index + 1}`,
	}));
}

function normalizePlannedScenes(
	plan: ParsedPlanResponse | null | undefined,
	fallbackPlan: PlannedScene[],
	targetDurationSeconds?: TargetDurationOption,
): PlannedScene[] {
	const rawScenes = plan?.scenes;
	if (!rawScenes?.length) return fallbackPlan;

	const normalized = rawScenes
		.slice(0, 7)
		.map((scene, index) => {
			const duration: 5 | 7 | 10 =
				scene.duration === 5 || scene.duration === 7 || scene.duration === 10
					? scene.duration
					: fallbackPlan[index]?.duration ?? 5;

			return {
				order:
					typeof scene.order === "number" && scene.order > 0
						? scene.order
						: index + 1,
				duration,
				goal: scene.goal?.trim() || fallbackPlan[index]?.goal || `Scene ${index + 1}`,
			};
		})
		.filter((scene) => scene.goal.length > 0);

	if (!normalized.length) return fallbackPlan;

	const totalDuration = normalized.reduce((sum, scene) => sum + scene.duration, 0);
	const targetDuration = targetDurationSeconds ?? totalDuration;

	if (Math.abs(totalDuration - targetDuration) > 5) {
		return fallbackPlan;
	}

	return normalized.map((scene, index) => ({
		...scene,
		order: index + 1,
	}));
}

function inferTopicKey(prompt: string): "rome" | "generic" {
	const normalized = prompt.toLowerCase();
	if (
		normalized.includes("empire romain") ||
		normalized.includes("rome") ||
		normalized.includes("romain")
	) {
		return "rome";
	}

	return "generic";
}

function buildFakeRomeScene(
	scene: PlannedScene,
	style: string,
): FakeSceneContent {
	const romeByOrder: Record<number, FakeSceneContent> = {
		1: {
			narration:
				"Au Ve siècle, l'Empire romain paraît immense. Mais ses frontières sont trop longues pour être défendues partout à la fois.",
			imagePrompt:
				"Low-angle shot of a weathered Roman frontier outpost overlooking a vast frozen river, exhausted legionaries scanning the horizon while distant barbarian silhouettes gather beyond the mist, cracked shields, wind-torn standards, winter light, looming danger, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow push in toward the frontier tower, legionaries bracing as silhouettes emerge through the fog",
		},
		2: {
			narration:
				"Les légions manquent d'hommes. Les provinces sont loin, les renforts arrivent trop tard, et chaque brèche encourage de nouvelles invasions.",
			imagePrompt:
				"Over-the-shoulder shot of a Roman general studying a giant campaign map inside a dim command tent, missing troop markers, messengers rushing in, mud-stained armor, flickering firelight, strained faces, sense of overstretch and panic, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow dolly back from the map table, messengers rushing as the general realizes the lines are collapsing",
		},
		3: {
			narration:
				"Pendant ce temps, l'Empire s'affaiblit de l'intérieur. Crises politiques, impôts lourds et économie fragile sapent l'autorité de Rome.",
			imagePrompt:
				"Dutch tilt shot inside a crowded Roman street where tax collectors confront exhausted citizens, shuttered market stalls, anxious faces, imperial banners hanging limp, marble facades stained with smoke, tense dusk atmosphere, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Handheld drift through the crowded street, citizens recoiling while tax collectors push forward",
		},
		4: {
			narration:
				"Les peuples barbares s'installent dans l'Empire et prennent de plus en plus de pouvoir. Rome ne contrôle déjà plus vraiment l'Occident.",
			imagePrompt:
				"Over-the-shoulder shot from a Roman palace balcony overlooking foreign warbands entering an imperial city, mixed standards, uneasy senators watching, guarded gates, torchlight reflecting on wet stone, authority visibly slipping away, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow crane down from the balcony as armed groups fill the city streets below",
		},
		5: {
			narration:
				"En 476, le chef germain Odoacre dépose Romulus Augustule, dernier empereur d'Occident. C'est la chute symbolique de l'Empire romain d'Occident.",
			imagePrompt:
				"Extreme close-up on an abandoned imperial crown beside a broken scepter in a silent throne room, Odoacer standing in shadow near cracked marble columns, drifting dust, extinguished braziers, cold finality in the air, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow zoom out from the fallen crown, revealing the empty throne and Odoacer in shadow",
		},
		6: {
			narration:
				"L'Empire d'Orient survit encore, mais l'Occident, lui, a cédé. Rome tombe moins en un jour qu'après des décennies d'usure.",
			imagePrompt:
				"Wide cinematic shot of ruined Roman monuments fading into dawn while surviving eastern banners glow faintly in the far distance, collapsed statues, drifting ash, empty forum, melancholy end-of-era atmosphere, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow dolly back across the ruined forum as dawn light reveals the scale of the loss",
		},
		7: {
			narration:
				"La chute de Rome n'est pas un accident soudain. C'est l'effet cumulé d'un empire trop vaste, trop fragile et trop divisé pour tenir.",
			imagePrompt:
				"Low-angle shot of colossal cracked Roman statues towering over a deserted forum, fractured maps and broken shields scattered across wet stone, storm clouds parting above the ruins, visual summary of imperial collapse, photorealistic, cinematic color grading (teal & orange), shallow depth of field, anamorphic lens flare, film grain",
			videoPrompt:
				"Slow pull back from the broken statues, revealing the empty forum and shattered symbols of empire",
		},
	};

	return (
		romeByOrder[scene.order] ?? {
			narration:
				"Rome s'affaiblit progressivement. Frontières, crises internes et invasions finissent par faire tomber l'Empire d'Occident.",
			imagePrompt: `Over-the-shoulder shot of a collapsing Roman world with military pressure, political tension, and visible imperial decline, ${style}`,
			videoPrompt: "Slow zoom out revealing the scale of imperial collapse",
		}
	);
}

function buildGenericFakeScene(
	prompt: string,
	scene: PlannedScene,
	style: string,
): FakeSceneContent {
	const baseSubject = prompt.trim() || "the topic";

	return {
		narration:
			scene.order === 1
				? `Voici l'idée clé pour comprendre ${baseSubject}. La première scène pose immédiatement l'enjeu principal.`
				: scene.goal.toLowerCase().includes("conclusion")
					? `Au final, ${baseSubject} s'explique par une suite logique de causes et de conséquences.`
					: `Cette étape développe ${baseSubject} avec un angle plus concret et un mécanisme visible.`,
		imagePrompt: `Over-the-shoulder shot illustrating ${baseSubject} through a dramatic frozen moment, clear foreground subject, layered background details, cinematic tension, ${style}`,
		videoPrompt:
			scene.order === 1
				? "Slow push in toward the subject as the central stakes become clear"
				: "Slow dolly back revealing the broader context around the subject",
	};
}

function buildFakeDecomposition(params: {
	prompt: string;
	style: string;
	plannedScenes: PlannedScene[];
}): DecomposedScene[] {
	const { prompt, style, plannedScenes } = params;
	const topicKey = inferTopicKey(prompt);

	return plannedScenes.map((scene) => {
		const content =
			topicKey === "rome"
				? buildFakeRomeScene(scene, style)
				: buildGenericFakeScene(prompt, scene, style);

		return {
			id: randomUUID(),
			order: scene.order,
			narration: content.narration,
			imagePrompt: content.imagePrompt,
			videoPrompt: content.videoPrompt,
			duration: scene.duration,
		};
	});
}

async function planScenesWithAI(params: {
	prompt: string;
	languageInstruction: string;
	toneInstruction: string;
	targetDurationSeconds?: TargetDurationOption;
	sceneCount?: SceneCountOption;
	openai: OpenAI;
}): Promise<ParsedPlanResponse | null> {
	const {
		prompt,
		languageInstruction,
		toneInstruction,
		targetDurationSeconds,
		sceneCount,
		openai,
	} = params;

	const durationInstruction = targetDurationSeconds
		? `Target total duration: ${targetDurationSeconds} seconds.`
		: `Target scene count: ${sceneCount ?? 4} scenes.`;

	const response = await openai.chat.completions.create({
		model: "gpt-4o",
		temperature: 0.7,
		response_format: { type: "json_object" },
		messages: [
			{
				role: "system",
				content: `You are a short-form video narrative planner for TikTok/Reels.

${languageInstruction}
${toneInstruction}

Your job is to choose the best scene structure before writing the script.

PLANNING RULES:
- Decide the number of scenes and their durations based on the topic density
- Use only scene durations of 5, 7, or 10 seconds
- Make the opening scene short and hooky
- Give more time to the densest explanatory beat
- Make the last scene land with a clear conclusion or payoff
- Prefer fewer scenes for simple topics, more scenes for broad topics
- For historical/explanatory topics, organize around cause -> escalation -> consequence

OUTPUT:
- Return valid JSON only
- Return:
  {
    "sceneCount": number,
    "scenes": [
      { "order": 1, "duration": 5|7|10, "goal": "..." }
    ]
  }
- goal must describe what that scene is for, not the full narration
- Keep goals concise and specific`,
			},
			{
				role: "user",
				content: `${durationInstruction}

Topic: ${prompt}`,
			},
		],
	});

	const raw = response.choices[0]?.message?.content;
	if (!raw) return null;

	try {
		return JSON.parse(raw) as ParsedPlanResponse;
	} catch {
		return null;
	}
}

export async function decomposePrompt(
	prompt: string,
	template: VideoTemplate,
	sceneCount: SceneCountOption | undefined,
	targetDurationSeconds: TargetDurationOption | undefined,
	language: VideoLanguage,
	character: VideoCharacter,
	tone: VideoTone,
	openai: OpenAI,
	fakeData?: string,
): Promise<DecomposeResult> {
	const style = VIDEO_TEMPLATE_STYLES[template];
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const characterDesc = CHARACTER_DESCRIPTION[character];
	const toneInstruction = TONE_INSTRUCTION[tone];
	const fallbackPlan = resolveScenePlan(targetDurationSeconds, sceneCount);
	const characterInstruction = buildCharacterInstruction(
		prompt,
		character,
		characterDesc,
		tone,
	);

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1000));
		return {
			scenes: buildFakeDecomposition({
				prompt,
				style,
				plannedScenes: fallbackPlan,
			}),
		};
	}

	const aiPlan = await planScenesWithAI({
		prompt,
		languageInstruction: langInstruction,
		toneInstruction,
		targetDurationSeconds,
		sceneCount,
		openai,
	});
	const plannedScenes = normalizePlannedScenes(
		aiPlan,
		fallbackPlan,
		targetDurationSeconds,
	);
	const resolvedSceneCount = plannedScenes.length;
	const cameraExamples = CAMERA_ANGLES.join(" / ");
	const planInstructions = plannedScenes
		.map(
			(scene) =>
				`- Scene ${scene.order}: ${scene.goal}, target duration ${scene.duration}s`,
		)
		.join("\n");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${characterInstruction}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${planInstructions}
- Respect the target duration for each scene
- Early scenes should hook fast, middle scenes should explain or escalate, final scene should land clearly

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
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms

---

STEP 3 — IMAGE PROMPTS:
- Write 1 rich prompt of 45 to 80 words
- Start with camera angle (${cameraExamples})
- Make the image instantly readable on a mobile screen
- Describe:
  1. the main subject
  2. the visible action
  3. the environment / era / architecture
  4. 2 or 3 concrete background details
  5. lighting and emotional atmosphere
- Use strong visual nouns and verbs, not generic summaries
- Prioritize one dominant focal point over overall complexity
- Keep the subject large, clear, and identifiable within the vertical frame
- Leave some negative space so captions can sit without covering the key action
- Prefer strong silhouette, contrast, and depth over cluttered detail
- If a central character exists, make them clearly visible and identifiable in the frame
- For historical topics with a modern character, keep the modern character outside the historical action itself
- For historical topics, use historically grounded architecture, clothing, props, and geography tied to the subject
- Avoid fantasy scale, anonymous desert ruins, pseudo-biblical robes, or imagery that could fit any random ancient civilization
- End EXACTLY with: "${style}"
- Vertical 9:16
- This is a still image prompt, so describe a frozen instant, not camera motion

---

STEP 4 — VIDEO PROMPTS:
${VIDEO_PROMPT_FEW_SHOT}

- Match scene energy
- Describe a specific camera move tied to the scene action
- Mention what the subject does during the shot
- Favor movement that feels strong in short-form vertical video
- Avoid slow neutral drift unless the scene is intentionally reflective
- The shot should have an obvious visual beat or reveal
- Max 24 words

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, imagePrompt, videoPrompt, duration
- imagePrompt must be substantially more detailed than the narration
- Avoid repeating the same wording across scenes

Return JSON with ${resolvedSceneCount} scenes.`;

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

	const scenes: DecomposedScene[] = plannedScenes.map((plannedScene, index) => {
		const s = parsed.scenes?.[index];
		const narration = s?.narration?.trim() || "";
		const order = typeof s?.order === "number" ? s.order : plannedScene.order;
		const duration: 5 | 7 | 10 =
			s?.duration === 5 || s?.duration === 7 || s?.duration === 10
				? s.duration
				: plannedScene.duration;

		return {
			id: randomUUID(),
			order,
			narration,
			imagePrompt: resolveImagePrompt(
				{
					narration,
					imagePrompt: s?.imagePrompt,
				},
				{ style, character, sourcePrompt: prompt },
			),
			videoPrompt: resolveVideoPrompt({
				videoPrompt: s?.videoPrompt,
			}),
			duration,
		};
	});

	return { scenes };
}
