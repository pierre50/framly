import { randomUUID } from "node:crypto";
import { fal } from "@fal-ai/client";
import {
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	normalizeVideoVisualStyle,
	type DecomposedScene,
	type SceneCountOption,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoCharacter,
	type VideoLanguage,
	type VideoSubcategory,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import OpenAI from "openai";
import {
	AUDIO_MODE_INSTRUCTION as RULE_AUDIO_MODE_INSTRUCTION,
	buildCharacterInstruction as buildCharacterInstructionFromRules,
	buildPromptContinuityPack as buildPromptContinuityPackFromRules,
	buildSceneContinuityContext,
	CAMERA_ANGLES as RULE_CAMERA_ANGLES,
	getPlanningBiasInstruction as getPlanningBiasInstructionFromRules,
	GLOBAL_NARRATION_RULES as RULE_GLOBAL_NARRATION_RULES,
	LANGUAGE_INSTRUCTION as RULE_LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT as RULE_NARRATION_FEW_SHOT,
	normalizePlannedScenes as normalizePlannedScenesFromRules,
	PRESET_INSTRUCTION as RULE_PRESET_INSTRUCTION,
	type ParsedPlanResponse,
	resolveScenePlan as resolveScenePlanFromRules,
	SCENE_CONTINUITY_RULES as RULE_SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION as RULE_TONE_INSTRUCTION,
	type CanonicalVisualStyle,
	usesNarrativeArc as usesNarrativeArcFromRules,
	VIDEO_PROMPT_FEW_SHOT as RULE_VIDEO_PROMPT_FEW_SHOT,
} from "./decomposeRules";
import {
	buildFakeDecomposition as buildFakeDecompositionFromFallbacks,
	buildFallbackSceneContent as buildFallbackSceneContentFromFallbacks,
} from "./decomposeFallbacks";
import { isFakeMode } from "./fakeMode";
import {
	normalizeSceneNarration as normalizeSceneNarrationFromValidation,
	violatesTypeQuality as violatesTypeQualityFromValidation,
} from "./decomposeValidation";
import {
	resolveImagePrompt,
	resolveVideoPrompt,
} from "../../services/video/scenePrompts";
import { getSubcategoryPromptProfile } from "../../services/video/subcategoryProfiles";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

export type TextGenerationProvider = "fal" | "openai";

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

interface FalAnyLLMResponse {
	output?: string;
	text?: string;
	response?: string;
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

- NEVER use Roman numerals (I, II, III, IV, V, VI…) in the narration
  → Always use Arabic numerals: 1, 2, 3, 4, 5…
  → This applies to dates, rankings, centuries, and any other numeric reference
  BAD: "au IIe siècle", "Henri IV", "chapitre III"
  GOOD: "au 2e siècle", "Henri 4", "chapitre 3"

BAD:
"Rome devient faible"

GOOD:
"Les frontières s'étendent sur des milliers de kilomètres. L'armée ne suffit plus. Les invasions passent."
`;

const SCENE_CONTINUITY_RULES = `
SCENE CONTINUITY RULES (CRITICAL):

- The scenes must feel connected, not like interchangeable examples
- Scene 1 must hook immediately with the clearest surprising fact, tension, or visual contradiction
- Each next scene must add a NEW beat:
  cause, proof, escalation, contrast, consequence, or payoff
- Do not restate the same idea with different wording
- The final scene must resolve, reframe, or land with a memorable takeaway
- Build visible progression across scenes:
  tighter stakes, clearer mechanism, stronger evidence, or more intense atmosphere
`;

const LANGUAGE_INSTRUCTION: Record<VideoLanguage, string> = {
	fr: "Write the narration in French. Write image prompts and video prompts in English.",
	en: "Write narration, image prompts, and video prompts in English.",
};

const AUDIO_MODE_INSTRUCTION: Record<VideoAudioMode, string> = {
	narration: `
AUDIO MODE: NARRATION

- The narration will be spoken aloud
- Keep the wording natural, direct, and easy to voice
- Favor short spoken sentences over literary prose
`,
	none: `
AUDIO MODE: NO NARRATION

- There will be no voice over
- Still write scene narration text for structure and editing, but keep it concise
- Favor visual beats, scene ideas, and short on-screen-text-friendly phrasing
`,
};

const PRESET_INSTRUCTION: Record<
	Exclude<VideoVisualStyle, "readable" | "cinematic" | "dream" | "surreal">,
	string
> = {
	none: `
PRESET: NONE

- Follow the user's prompt directly
- Do not impose a niche aesthetic unless the prompt explicitly asks for one
`,
	historical: `
PRESET: HISTORICAL EXPLAINER

- Favor concrete actors, places, dates, institutions, and mechanisms
- Build a clean educational progression rather than abstract summary
- Keep every beat legible for short-form history content
`,
	science: `
PRESET: SCIENCE EXPLAINER

- Favor mechanism, cause-and-effect, and concrete visible symptoms or reactions
- Make each scene unlock one clear step in the explanation
- Keep the language accessible without becoming vague
`,
	documentary: `
PRESET: DOCUMENTARY

- Favor grounded observational realism and believable environments
- Show evidence, process, or consequence instead of overselling spectacle
- Keep the progression factual, visual, and concrete
`,
	construction: `
PRESET: CONSTRUCTION / BUILD

- Favor real physical progression across scenes
- Show the project moving through clear stages: site, build, finishing, reveal
- Prioritize environment continuity, tools, materials, and visible chantier logic
`,
	before_after: `
PRESET: BEFORE / AFTER

- Build around a sharp visual contrast between the starting state and the transformed result
- Make the transition stages easy to read, not overly abstract
- Land the final scene on a satisfying reveal
`,
	restoration: `
PRESET: RESTORATION

- Favor worn materials, repair steps, and tactile improvement
- Show damage, intervention, and renewed state with visible contrast
- Keep the craft details grounded and satisfying
`,
	makeover: `
PRESET: MAKEOVER

- Favor aspirational transformation, polished reveal, and premium clarity
- Move quickly from ordinary or dated to upgraded and visually satisfying
- Keep the final payoff strong and instantly shareable
`,
	what_if: `
PRESET: WHAT IF

- Frame the concept as an alternate reality or sharp hypothetical divergence
- The opening must make the changed premise obvious immediately
- Favor strong before/after contrast, surprising consequence, and clear visual payoff
`,
	mashup: `
PRESET: MASHUP

- Combine two worlds, eras, or logics in one instantly readable premise
- The opening must make the collision obvious immediately
- Keep the absurdity coherent enough to read fast on mobile
`,
	absurd: `
PRESET: ABSURD

- Favor one bold ridiculous premise over many weak weird details
- The first scene must be immediately surprising and visually clear
- Keep the humor compact, visual, and easy to understand
`,
	body: `
PRESET: BODY / PHYSICAL FEELING

- Favor bodily signals, weakness, tension, pain, hunger, dizziness, or altered energy
- Make the viewer feel the physical state through concrete symptoms and imagery
- Keep the progression embodied, not abstract
`,
	mental: `
PRESET: MENTAL / INNER STATE

- Favor perception shifts, isolation, stress, dread, or dissociation made visible
- Let the scenes move through emotional or mental escalation
- Keep the imagery readable and emotionally coherent
`,
	pov: `
PRESET: POV / IMMERSION

- Make the viewer feel dropped directly into the experience
- Favor immediate framing, direct sensory cues, and a strong present-tense beat
- Keep the progression subjective but clear
`,
	dreamcore: `
PRESET: DREAMCORE

- Favor nostalgic empty spaces, soft light, pastel or washed tones, and emotionally loaded stillness
- Use dream logic that stays gentle, melancholic, and readable
- Avoid loud horror cues unless the user explicitly asks for them
`,
	liminal: `
PRESET: LIMINAL

- Favor transitional spaces: poolrooms, corridors, malls, schools, lobbies, stairwells, hotels
- Make the scene feel empty, quiet, and eerily familiar
- Use stillness, repetition, flat or veiled light, and subtle unease over spectacle
`,
	weirdcore: `
PRESET: WEIRDCORE

- Favor broken logic, strange signage, uncanny childlike objects, odd text, and internet-born surrealism
- The world should feel wrong in a memorable, symbolic way
- Keep the imagery weird but still visually coherent enough to read fast on mobile
`,
	analog_horror: `
PRESET: ANALOG HORROR

- Favor archival dread, degraded media, CCTV or VHS cues, implied threat, and unsettling realism
- Let the fear come from evidence, atmosphere, and what is barely visible
- Avoid gore unless the user explicitly asks for it
`,
	archive_vhs: `
PRESET: ARCHIVE / VHS

- Favor found footage, broadcast recordings, institutional archives, recovered tapes, and dated documentary texture
- Make the image feel like a document or recording rather than a polished staged shot
- Use imperfections, timestamps, signal loss, scan lines, or media wear only when they help readability
`,
	ps2: `
PRESET: PS2 NOSTALGIA

- Favor retro 3D game-space feeling, low-poly forms, foggy depth, sparse environments, and eerie digital emptiness
- The world should feel explorable, nostalgic, and slightly uncanny
- Avoid ultra-modern glossy sci-fi polish
`,
	disposable_film: `
PRESET: DISPOSABLE FILM

- Favor candid memory energy, direct flash, grain, imperfect framing, nightlife or lived-in realism
- Images should feel photographed in a real moment, not overdesigned
- Let imperfections add credibility and mood
`,
	editorial: `
PRESET: EDITORIAL

- Favor strong styling, sculpted light, confident composition, premium attitude, and magazine-grade clarity
- Every frame should feel intentionally designed, not accidental
- Push elegance, pose, silhouette, and texture
`,
};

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
		return "NO CENTRAL CHARACTER: each scene must still have a strong visual subject, but do NOT introduce a human, person, presenter, swimmer, diver, silhouette, or figure as the main focus. Prefer architecture, objects, landscapes, symbols, or empty liminal space as the dominant focal point.";
	}

	const historicalTopic = isHistoricalTopic(prompt);
	const modernCharacter = MODERN_CHARACTERS.has(character);
	const groundedTone = tone === "serious" || tone === "dramatic";

	if (historicalTopic && groundedTone && modernCharacter) {
		return `CENTRAL CHARACTER: "${characterDesc}" must stay visually consistent in every scene, but must NOT appear as a literal person inside the historical event. Use them as a present-day narrator or observer in the foreground, while the historical world appears through maps, visions, murals, reflections, miniatures, projections, or reconstructed tableaux behind them.`;
	}

	return `CENTRAL CHARACTER: "${characterDesc}" must be active in every scene and remain visually consistent from scene to scene. Keep the same identity, body design, face or skull structure, outfit, color palette, and silhouette unless the script explicitly requires a change. Do not invent unexplained visual variations.`;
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

const FAL_TEXT_MODEL = "anthropic/claude-3.5-sonnet";

async function planScenesWithAI(params: {
	prompt: string;
	languageInstruction: string;
	toneInstruction: string;
	visualStyle: CanonicalVisualStyle;
	targetDurationSeconds?: TargetDurationOption;
	sceneCount?: SceneCountOption;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	lowQuality?: boolean;
}): Promise<ParsedPlanResponse | null> {
	const {
		prompt,
		languageInstruction,
		toneInstruction,
		visualStyle,
		targetDurationSeconds,
		sceneCount,
		provider,
		openaiApiKey,
		falApiKey,
		lowQuality = false,
	} = params;
	const narrativeArc = usesNarrativeArcFromRules(visualStyle);

	const durationInstruction = targetDurationSeconds
		? `Target total duration: ${targetDurationSeconds} seconds.`
		: `Target scene count: ${sceneCount ?? 4} scenes.`;

	const systemPrompt = `You are a short-form video narrative planner for TikTok/Reels.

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
- Avoid structures where two scenes — adjacent or not — cover the same specific event, date, person, or fact. Each concrete anchor must appear exactly once across the full plan. If you use an event as a hook in scene 1, do not bring it back as a climax or payoff later
- If the topic is explanatory, make sure the middle scenes each unlock a distinct mechanism or consequence
- If the topic is atmospheric, make each scene shift the space, tension, or emotional temperature
- ${getPlanningBiasInstructionFromRules(visualStyle)}
- ${
		narrativeArc
			? "Use a clear story arc with hook -> development -> payoff. For explanatory or historical topics, organize around cause -> escalation -> consequence."
			: "Favor an atmospheric progression over a didactic story arc. Move through spaces, moods, or reveals instead of forcing cause -> consequence narration."
	}

OUTPUT:
- Return valid JSON only
- Return:
  {
    "sceneCount": number,
    "scenes": [
      {
        "order": 1,
        "duration": 5|7|10,
        "goal": "...",
        "intent": "hook|setup|explanation|escalation|reveal|climax|payoff|exploration|distortion|release",
        "energy": "...",
        "ambience": "..."
      }
    ]
  }
- goal must describe what that scene is for, not the full narration
- intent must describe the editorial function of the scene
- energy must be short and immediately usable for pacing and camera behavior
- ambience must describe the scene mood, lighting, texture, and world feeling in one short line
- Keep goals concise and specific`;
	const userPrompt = `${durationInstruction}

Topic: ${prompt}`;
	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider,
		openaiApiKey,
		falApiKey,
		temperature: 0.7,
		lowQuality,
	});
	if (!raw) return null;

	try {
		return parseJson<ParsedPlanResponse>(raw);
	} catch {
		return null;
	}
}

function extractJsonBlock(raw: string): string {
	const trimmed = raw.trim();
	const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fencedMatch?.[1]) {
		return fencedMatch[1].trim();
	}

	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		return trimmed.slice(firstBrace, lastBrace + 1);
	}

	return trimmed;
}

function parseJson<T>(raw: string): T {
	return JSON.parse(extractJsonBlock(raw)) as T;
}

function tryParseJson<T>(raw: string | null | undefined): T | null {
	if (!raw) return null;

	try {
		return parseJson<T>(raw);
	} catch {
		return null;
	}
}

async function generateJsonText(params: {
	systemPrompt: string;
	userPrompt: string;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	temperature: number;
	lowQuality?: boolean;
}): Promise<string | null> {
	const {
		systemPrompt,
		userPrompt,
		provider,
		openaiApiKey,
		falApiKey,
		temperature,
		lowQuality = false,
	} = params;

	if (provider === "fal") {
		if (!falApiKey) {
			throw new Error("FAL_KEY manquante pour la décomposition des scènes");
		}

		fal.config({ credentials: falApiKey });
		const result = await fal.subscribe("fal-ai/any-llm", {
			input: {
				model: FAL_TEXT_MODEL,
				prompt: `${systemPrompt}\n\nUSER REQUEST:\n${userPrompt}`,
				temperature,
			},
		});

		const output = result.data as FalAnyLLMResponse;
		return output.output ?? output.text ?? output.response ?? null;
	}

	if (!openaiApiKey) {
		throw new Error(
			"OPENAI_API_KEY manquante pour la décomposition des scènes",
		);
	}

	const openai = new OpenAI({ apiKey: openaiApiKey });
	const response = await openai.chat.completions.create({
		model: lowQuality ? "gpt-4o-mini" : "gpt-4o",
		temperature,
		response_format: { type: "json_object" },
		messages: [
			{ role: "system", content: systemPrompt },
			{ role: "user", content: userPrompt },
		],
	});

	return response.choices[0]?.message?.content ?? null;
}

interface DecomposePromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: VideoLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	subCategory: VideoSubcategory;
	audioMode: VideoAudioMode;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
}

export async function decomposePrompt({
	prompt,
	template,
	sceneCount,
	targetDurationSeconds,
	language,
	character,
	tone,
	visualStyle,
	subCategory,
	audioMode,
	provider,
	openaiApiKey,
	falApiKey,
	fakeData,
	lowQuality = false,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const style = [
		VIDEO_TEMPLATE_STYLES[template],
		VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
	]
		.filter(Boolean)
		.join(", ");
	const langInstruction = RULE_LANGUAGE_INSTRUCTION[language];
	const toneInstruction = RULE_TONE_INSTRUCTION[tone];
	const audioModeInstruction = RULE_AUDIO_MODE_INSTRUCTION[audioMode];
	const presetInstruction = RULE_PRESET_INSTRUCTION[normalizedVisualStyle];
	const subcategoryProfile = getSubcategoryPromptProfile(subCategory);
	const continuityPack = buildPromptContinuityPackFromRules(
		prompt,
		normalizedVisualStyle,
	);
	const fallbackPlan = resolveScenePlanFromRules(
		prompt,
		normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
	);
	const characterInstruction = buildCharacterInstructionFromRules(
		prompt,
		character,
		tone,
	);

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1000));
		return {
			scenes: buildFakeDecompositionFromFallbacks({
				prompt,
				style,
				plannedScenes: fallbackPlan,
				visualStyle: normalizedVisualStyle,
			}),
		};
	}

	const aiPlan = await planScenesWithAI({
		prompt,
		languageInstruction: langInstruction,
		toneInstruction,
		visualStyle: normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
		provider,
		openaiApiKey,
		falApiKey,
		lowQuality,
	});
	const plannedScenes = normalizePlannedScenesFromRules(
		aiPlan,
		fallbackPlan,
		normalizedVisualStyle,
		targetDurationSeconds,
	);
	const resolvedSceneCount = plannedScenes.length;
	const cameraExamples = RULE_CAMERA_ANGLES.join(" / ");
	const planInstructions = plannedScenes
		.map(
			(scene) =>
				`- Scene ${scene.order}: ${scene.goal}, target duration ${scene.duration}s, intent=${scene.intent}, energy=${scene.energy}, ambience=${scene.ambience}`,
		)
		.join("\n");
	const narrativeStructureInstruction = usesNarrativeArcFromRules(
		normalizedVisualStyle,
	)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: `STRUCTURE:
ATMOSPHERE -> SPATIAL DETAIL -> EMOTIONAL SHIFT`;
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArcFromRules(normalizedVisualStyle)
				? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms`
				: `If tone is serious or dramatic:
- No modern references unless the user's prompt explicitly asks for them
- Stay grounded in concrete sensory detail
- For atmospheric presets, prefer visual precision and emotional coherence over explanation`
			: "";
	const styleTighteningRules = (() => {
		switch (normalizedVisualStyle) {
			case "science":
				return `If the preset is science:
- Every scene must unlock a visible mechanism, symptom, reaction, or consequence
- Avoid vague "the body reacts" or "science explains" phrasing
- Prefer concrete verbs, material changes, or body-state shifts over wonder language`;
			case "documentary":
				return `If the preset is documentary:
- The hook should start from a visible real-world oddity, gesture, tool, material, place, or proof
- Do not romanticize the subject too early
- Avoid lines about passion, beauty, craftsmanship, calm, or meaning unless they are earned by a concrete process beat
- Prefer tactile verbs and visible actions over admiration`;
			case "what_if":
				return `If the preset is what_if:
- Scene 1 must expose the changed premise immediately
- Each next scene should show one new visible consequence of that divergence
- Do not hide the alternate reality behind slow explanation`;
			case "mashup":
				return `If the preset is mashup:
- Scene 1 must make the crossover readable in one glance
- Keep one dominant collision of worlds, eras, or symbols per scene
- Avoid stacking multiple mashup ideas in the same beat`;
			case "absurd":
				return `If the preset is absurd:
- Keep the joke compact and visually legible
- Use one absurd contradiction or reaction per scene
- Avoid random nonsense and long setup lines`;
			case "dreamcore":
				return `If the preset is dreamcore:
- Favor empty or near-empty spaces, soft nostalgia, and emotionally strange stillness
- Avoid turning the mood into explicit horror
- Keep the narration light and image-first`;
			case "liminal":
				return `If the preset is liminal:
- Favor transitional architecture, silence, and familiarity gone slightly wrong
- Avoid loud reveals or busy scene descriptions
- Keep the wording sparse, precise, and eerie`;
			case "weirdcore":
				return `If the preset is weirdcore:
- Use one coherent broken-logic detail per scene
- Keep the weirdness readable, not muddy
- Favor odd signs, rules, or childlike wrongness over generic chaos`;
			case "analog_horror":
				return `If the preset is analog_horror:
- Treat each scene like degraded evidence
- Reveal one new anomaly, clue, or implied threat at a time
- Avoid gore-forward writing or glossy cinematic beauty`;
			case "archive_vhs":
				return `If the preset is archive_vhs:
- Treat the video like recovered footage or a dated recording
- Keep the documentary credibility strong
- Favor clue, record, timestamp, or broadcast logic over pure atmosphere`;
			case "ps2":
				return `If the preset is ps2:
- Make the world feel like a forgotten playable level
- Favor low-poly emptiness, fog, and simple memorable landmarks
- Avoid ultra-realistic or modern-polish language`;
			case "disposable_film":
				return `If the preset is disposable_film:
- Keep the feeling candid, flash-lit, imperfect, and lived-in
- Favor real moments over polished compositions
- Avoid luxury-ad language or over-controlled staging`;
			case "editorial":
				return `If the preset is editorial:
- Keep every scene intentionally styled and composed
- Favor silhouette, light, fabric, texture, attitude, or gesture as the dominant beat
- Avoid generic documentary phrasing and stock-photo wording`;
			default:
				return "";
		}
	})();

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${audioModeInstruction}

${presetInstruction}

${
	subcategoryProfile.decomposeInstruction
		? `SUBCATEGORY PROFILE:\n${subcategoryProfile.decomposeInstruction}`
		: ""
}

${characterInstruction}

TYPE-SPECIFIC DIRECTION:
- ${getPlanningBiasInstructionFromRules(normalizedVisualStyle)}
- Continuity focus: ${continuityPack.continuityFocus}
- Required elements: ${continuityPack.requiredElements.join("; ")}
- Forbidden elements: ${continuityPack.forbiddenElements.join("; ")}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${planInstructions}
- Respect the target duration for each scene
- Early scenes should hook fast, middle scenes should explain or escalate, final scene should land clearly
- Treat intent, energy, and ambience as mandatory directing constraints, not optional inspiration
- Keep the same world logic across scenes while letting the intensity progress

---

STEP 2 — NARRATION:
${RULE_NARRATION_FEW_SHOT}

${RULE_GLOBAL_NARRATION_RULES}

${RULE_SCENE_CONTINUITY_RULES}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable
- Make the first line of scene 1 feel immediately scroll-stopping
- Prefer direct statements over intro phrases or throat-clearing
- Avoid generic openings like "Voici", "Imagine", "Dans cette scène", "On voit"
- If the topic is historical or factual, anchor scenes with named actors, places, dates, institutions, or concrete mechanisms whenever possible
- If the tone is humor, keep the joke compact and built on a real contrast, not random chaos

${narrativeStructureInstruction}

NARRATION LENGTH:
- 5s ≈ 22–28 words
- 7s ≈ 35–45 words
- 10s ≈ 45–60 words

${toneSpecificNarrationRules}
${styleTighteningRules}

---

STEP 3 — IMAGE PROMPTS:
- Write 1 rich prompt of 45 to 80 words
- Start with camera angle (${cameraExamples})
- Write an actual image-generation prompt, not prompt-writing instructions
- Never use meta phrases like "main subject", "single decisive visual moment", "easy to read instantly", "vertical 9:16", "keyframe", or "negative space for captions"
- Make the image instantly readable on a mobile screen
- Treat each image as a production-ready keyframe for the exact scene beat
- Make the scene intent, energy, and ambience instantly visible in the frame itself
- Describe:
  1. the main subject
  2. the visible action
  3. the environment / era / architecture
  4. 2 or 3 concrete background details
  5. lighting and emotional atmosphere
- Use strong visual nouns and verbs, not generic summaries
- Name specific objects, materials, places, or symbols instead of vague labels like "chaos", "energy", "tension", or "dramatic scene"
- Prioritize one dominant focal point over overall complexity
- Keep the subject large, clear, and identifiable within the vertical frame
- Leave some negative space so captions can sit without covering the key action
- Prefer strong silhouette, contrast, and depth over cluttered detail
- If a central character exists, make them clearly visible and identifiable in the frame
- For historical topics with a modern character, keep the modern character outside the historical action itself
- For historical topics, use historically grounded architecture, clothing, props, and geography tied to the subject
- Avoid fantasy scale, anonymous desert ruins, pseudo-biblical robes, or imagery that could fit any random ancient civilization
- Avoid generic stock-photo phrasing such as "person standing", "dramatic background", "cinematic atmosphere", or "epic composition" unless followed by concrete specifics
- Never depict explicit blood, open wounds, gore, or direct acts of physical violence (stabbing, impaling, decapitation, severed limbs). Imply violent moments through reactions, expressions, aftermath, or symbolic framing instead
- Freeze one decisive instant with a readable action or reaction
- Use this image template: ${continuityPack.imageTemplate}
- End EXACTLY with: "${style}"
- Vertical 9:16
- This is a still image prompt, so describe a frozen instant, not camera motion

---

STEP 4 — VIDEO PROMPTS:
${RULE_VIDEO_PROMPT_FEW_SHOT}

- Match scene energy
- Describe a specific camera move tied to the scene action
- Mention what the subject does during the shot
- Favor movement that feels strong in short-form vertical video
- Avoid slow neutral drift unless the scene is intentionally reflective
- The shot should have an obvious visual beat or reveal
- Prefer one clean motion idea over multiple competing camera instructions
- Use clear verbs like push in, whip pan, crane down, snap zoom, orbit, reveal, recoil, turn, collapse, enter
- Make the motion feel physically filmable from the still image
- The move must reflect the planned intent and energy of the scene
- Use this video template: ${continuityPack.videoTemplate}
- Max 24 words

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, imagePrompt, videoPrompt, duration
- imagePrompt must be substantially more detailed than the narration
- Avoid repeating the same wording across scenes
- Before finalizing, self-check that every scene has a distinct purpose, distinct visual beat, and distinct narration beat

Return JSON with ${resolvedSceneCount} scenes.`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		openaiApiKey,
		falApiKey,
		temperature: 0.9,
		lowQuality,
	});
	if (!raw) return { scenes: [], userError: "No response" };

	let parsed = tryParseJson<ParsedDecomposeResponse>(raw);
	if (!parsed) {
		const retryRaw = await generateJsonText({
			systemPrompt,
			userPrompt: `Prompt: ${prompt}

Return strictly valid JSON. Do not add markdown fences, commentary, or any text before or after the JSON object.`,
			provider,
			openaiApiKey,
			falApiKey,
			temperature: 0.3,
			lowQuality,
		});
		parsed = tryParseJson<ParsedDecomposeResponse>(retryRaw);
	}

	if (!parsed) {
		return {
			scenes: buildFakeDecompositionFromFallbacks({
				prompt,
				style,
				plannedScenes,
				visualStyle: normalizedVisualStyle,
			}),
		};
	}

	const scenes: DecomposedScene[] = plannedScenes.map((plannedScene, index) => {
		const s = parsed.scenes?.[index];
		const fallbackScene = buildFallbackSceneContentFromFallbacks(
			prompt,
			plannedScene,
			style,
			normalizedVisualStyle,
		);
		const sceneContinuityContext = buildSceneContinuityContext(
			plannedScenes,
			index,
			normalizedVisualStyle,
		);
		const order = typeof s?.order === "number" ? s.order : plannedScene.order;
		const duration: 5 | 7 | 10 =
			s?.duration === 5 || s?.duration === 7 || s?.duration === 10
				? s.duration
				: plannedScene.duration;
		const useFallbackForQuality = violatesTypeQualityFromValidation(
			normalizedVisualStyle,
			s,
		);
		const narration = useFallbackForQuality
			? fallbackScene.narration
			: (normalizeSceneNarrationFromValidation(s?.narration) ??
				fallbackScene.narration);
		const selectedImagePrompt = useFallbackForQuality
			? fallbackScene.imagePrompt
			: (s?.imagePrompt ?? fallbackScene.imagePrompt);
		const selectedVideoPrompt = useFallbackForQuality
			? fallbackScene.videoPrompt
			: (s?.videoPrompt ?? fallbackScene.videoPrompt);

		return {
			id: randomUUID(),
			order,
			narration,
			imagePrompt: resolveImagePrompt(
				{
					narration,
					imagePrompt: selectedImagePrompt,
				},
				{
					style,
					character,
					visualStyle,
					subCategory,
					sourcePrompt: `${prompt}. ${sceneContinuityContext}`,
				},
			),
			videoPrompt: resolveVideoPrompt(
				{
					narration,
					imagePrompt: selectedImagePrompt,
					videoPrompt: selectedVideoPrompt,
				},
				{
					visualStyle: normalizedVisualStyle,
					subCategory,
					sourcePrompt: `${prompt}. ${sceneContinuityContext}`,
				},
			),
			duration,
		};
	});

	return { scenes };
}
