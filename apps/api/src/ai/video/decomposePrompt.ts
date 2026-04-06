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
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import OpenAI from "openai";
import { isFakeMode } from "./fakeMode";
import {
	resolveImagePrompt,
	resolveVideoPrompt,
} from "../../services/video/scenePrompts";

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

interface PlannedScene {
	order: number;
	duration: 5 | 7 | 10;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
}

type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

interface ParsedPlanScene {
	order?: number;
	duration?: number;
	goal?: string;
	intent?: string;
	energy?: string;
	ambience?: string;
}

interface ParsedPlanResponse {
	sceneCount?: number;
	scenes?: ParsedPlanScene[];
}

interface FalAnyLLMResponse {
	output?: string;
	text?: string;
	response?: string;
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

function usesNarrativeArc(visualStyle: CanonicalVisualStyle): boolean {
	return (
		visualStyle === "historical" ||
		visualStyle === "science" ||
		visualStyle === "documentary" ||
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover" ||
		visualStyle === "what_if" ||
		visualStyle === "mashup" ||
		visualStyle === "absurd" ||
		visualStyle === "body" ||
		visualStyle === "mental" ||
		visualStyle === "pov" ||
		visualStyle === "analog_horror" ||
		visualStyle === "archive_vhs"
	);
}

function usesAtmosphericArc(visualStyle: CanonicalVisualStyle): boolean {
	return !usesNarrativeArc(visualStyle);
}

function inferSceneIntent(
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const normalizedGoal = goal.toLowerCase();

	if (order === 1) return "hook";
	if (order === totalScenes) return "payoff";
	if (normalizedGoal.includes("climax")) return "climax";
	if (normalizedGoal.includes("conclusion")) return "payoff";
	if (normalizedGoal.includes("setup")) return "setup";
	if (normalizedGoal.includes("cause")) return "explanation";
	if (normalizedGoal.includes("escalation")) return "escalation";
	if (normalizedGoal.includes("distortion")) return "distortion";
	if (normalizedGoal.includes("release")) return "release";
	if (normalizedGoal.includes("exploration")) return "exploration";
	return order < totalScenes / 2 ? "development" : "reveal";
}

function inferSceneEnergy(
	visualStyle: CanonicalVisualStyle,
	goal: string,
	order: number,
	totalScenes: number,
): string {
	const normalizedGoal = goal.toLowerCase();

	if (usesAtmosphericArc(visualStyle)) {
		if (order === 1) return "intriguing";
		if (order === totalScenes) return "lingering";
		if (normalizedGoal.includes("distortion")) return "unsettling";
		return "hypnotic";
	}

	if (order === 1) return "urgent";
	if (order === totalScenes) return "decisive";
	if (normalizedGoal.includes("climax")) return "explosive";
	if (normalizedGoal.includes("escalation")) return "rising";
	if (normalizedGoal.includes("cause")) return "tense";
	return "driven";
}

function inferSceneAmbience(
	visualStyle: CanonicalVisualStyle,
	intent: string,
): string {
	switch (visualStyle) {
		case "historical":
			return "grounded historical detail, concrete stakes, period clarity, educational momentum";
		case "science":
			return "clear mechanism visualization, readable cause and effect, grounded educational clarity";
		case "documentary":
			return "observational realism, concrete evidence, believable environment, factual momentum";
		case "construction":
			return intent === "hook"
				? "clear chantier starting state, visible stakes, strong before-build readability"
				: "grounded physical progression, tools, materials, site continuity, satisfying build logic";
		case "before_after":
			return intent === "hook"
				? "obvious starting state, strong room or object identity, clear transformation setup"
				: "high-contrast transformation beats, satisfying visual upgrade, readable before-and-after logic";
		case "restoration":
			return "aged materials, tactile repair detail, visible wear turning into renewed craft";
		case "makeover":
			return "premium aspirational styling, clean upgrade, polished reveal energy";
		case "what_if":
			return intent === "hook"
				? "immediate divergence from reality, high-contrast reveal, sharp thumbnail readability"
				: "alternate-world logic made visible through strong environmental consequences";
		case "mashup":
			return "impossible crossover made instantly readable through one strong world collision";
		case "absurd":
			return "bold absurd premise, punchy visual contrast, readable comedic escalation";
		case "body":
			return "physical distress or sensation made visible through body signals, weakness, tension, or altered energy";
		case "mental":
			return "subjective perception, emotional drift, dissociation or dread made visually coherent";
		case "pov":
			return "direct first-person immersion, immediate sensory framing, present-tense experience";
		case "dreamcore":
			return "soft haze, pastel emptiness, nostalgic stillness, emotionally loaded silence";
		case "liminal":
			return "fluorescent quiet, empty transitional architecture, eerie familiarity, suspended time";
		case "weirdcore":
			return "broken symbolism, strange signage, uncanny childlike wrongness, coherent visual confusion";
		case "analog_horror":
			return "degraded media evidence, surveillance dread, ominous realism, threat barely visible";
		case "archive_vhs":
			return "dated documentary texture, recovered footage realism, archival wear, institutional unease";
		case "ps2":
			return "foggy retro 3D emptiness, low-poly nostalgia, explorable digital solitude";
		case "disposable_film":
			return "flash-lit candid realism, grain, imperfect memory, lived-in spontaneity";
		case "editorial":
			return "sculpted light, premium styling, strong silhouette, magazine-grade control";
		case "none":
		default:
			return usesNarrativeArc(visualStyle)
				? "clear readable tension, grounded realism, strong contrast, decisive visual storytelling"
				: "readable atmosphere, clean depth, strong subject separation, emotionally coherent mood";
	}
}

function resolveScenePlan(
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
): PlannedScene[] {
	const presetDurations: Record<TargetDurationOption, Array<5 | 7 | 10>> = {
		15: [5, 5, 5],
		30: [5, 5, 7, 7, 5],
		45: [5, 7, 10, 7, 10, 5],
		60: [5, 7, 10, 10, 10, 10, 7],
	};

	const narrativeGoalSets: Record<number, string[]> = {
		1: ["Single decisive beat"],
		2: ["Hook", "Conclusion"],
		3: ["Hook", "Cause", "Conclusion"],
		4: ["Hook", "Setup", "Escalation", "Conclusion"],
		5: ["Hook", "Setup", "Escalation", "Climax", "Conclusion"],
		6: [
			"Hook",
			"Setup",
			"Escalation 1",
			"Escalation 2",
			"Climax",
			"Conclusion",
		],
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
	const atmosphericGoalSets: Record<number, string[]> = {
		1: ["Single striking atmosphere"],
		2: ["Entrance", "Afterglow"],
		3: ["Threshold", "Drift", "Release"],
		4: ["Entrance", "Exploration", "Distortion", "Release"],
		5: ["Entrance", "Exploration", "Deepening", "Distortion", "Release"],
		6: [
			"Entrance",
			"Exploration",
			"Deepening 1",
			"Deepening 2",
			"Distortion",
			"Release",
		],
		7: [
			"Entrance",
			"Exploration",
			"Deepening 1",
			"Deepening 2",
			"Deepening 3",
			"Distortion",
			"Release",
		],
	};

	const fallbackCount = sceneCount ?? 4;
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from(
			{ length: fallbackCount },
			(_, index) =>
				(index === 0 || index === fallbackCount - 1 ? 5 : 7) as 5 | 7 | 10,
		);

	const goalsByStyle = usesNarrativeArc(visualStyle)
		? narrativeGoalSets
		: atmosphericGoalSets;
	const goals = goalsByStyle[durations.length] ?? goalsByStyle[4]!;

	return durations.map((duration, index) => {
		const order = index + 1;
		const goal = goals[index] ?? `Scene ${order}`;
		const intent = inferSceneIntent(goal, order, durations.length);
		return {
			order,
			duration,
			goal,
			intent,
			energy: inferSceneEnergy(visualStyle, goal, order, durations.length),
			ambience: inferSceneAmbience(visualStyle, intent),
		};
	});
}

function normalizePlannedScenes(
	plan: ParsedPlanResponse | null | undefined,
	fallbackPlan: PlannedScene[],
	visualStyle: CanonicalVisualStyle,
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
					: (fallbackPlan[index]?.duration ?? 5);

			return {
				order:
					typeof scene.order === "number" && scene.order > 0
						? scene.order
						: index + 1,
				duration,
				goal:
					scene.goal?.trim() ||
					fallbackPlan[index]?.goal ||
					`Scene ${index + 1}`,
				intent:
					scene.intent?.trim() ||
					fallbackPlan[index]?.intent ||
					inferSceneIntent(
						scene.goal?.trim() || `Scene ${index + 1}`,
						index + 1,
						rawScenes.length,
					),
				energy:
					scene.energy?.trim() ||
					fallbackPlan[index]?.energy ||
					inferSceneEnergy(
						visualStyle,
						scene.goal?.trim() || `Scene ${index + 1}`,
						index + 1,
						rawScenes.length,
					),
				ambience:
					scene.ambience?.trim() ||
					fallbackPlan[index]?.ambience ||
					inferSceneAmbience(
						visualStyle,
						inferSceneIntent(
							scene.goal?.trim() || `Scene ${index + 1}`,
							index + 1,
							rawScenes.length,
						),
					),
			};
		})
		.filter((scene) => scene.goal.length > 0);

	if (!normalized.length) return fallbackPlan;

	const totalDuration = normalized.reduce(
		(sum, scene) => sum + scene.duration,
		0,
	);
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

function buildFallbackSceneContent(
	prompt: string,
	scene: PlannedScene,
	style: string,
): FakeSceneContent {
	const topicKey = inferTopicKey(prompt);

	return topicKey === "rome"
		? buildFakeRomeScene(scene, style)
		: buildGenericFakeScene(prompt, scene, style);
}

function buildFakeDecomposition(params: {
	prompt: string;
	style: string;
	plannedScenes: PlannedScene[];
}): DecomposedScene[] {
	const { prompt, style, plannedScenes } = params;

	return plannedScenes.map((scene) => {
		const content = buildFallbackSceneContent(prompt, scene, style);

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
	visualStyle: CanonicalVisualStyle;
	targetDurationSeconds?: TargetDurationOption;
	sceneCount?: SceneCountOption;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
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
	} = params;
	const narrativeArc = usesNarrativeArc(visualStyle);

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
- Avoid structures where two adjacent scenes do the same job
- If the topic is explanatory, make sure the middle scenes each unlock a distinct mechanism or consequence
- If the topic is atmospheric, make each scene shift the space, tension, or emotional temperature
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
}): Promise<string | null> {
	const {
		systemPrompt,
		userPrompt,
		provider,
		openaiApiKey,
		falApiKey,
		temperature,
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
		model: "gpt-4o",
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
	audioMode: VideoAudioMode;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	fakeData?: string;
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
	audioMode,
	provider,
	openaiApiKey,
	falApiKey,
	fakeData,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const style = [
		VIDEO_TEMPLATE_STYLES[template],
		VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
	]
		.filter(Boolean)
		.join(", ");
	const langInstruction = LANGUAGE_INSTRUCTION[language];
	const characterDesc = CHARACTER_DESCRIPTION[character];
	const toneInstruction = TONE_INSTRUCTION[tone];
	const audioModeInstruction = AUDIO_MODE_INSTRUCTION[audioMode];
	const presetInstruction = PRESET_INSTRUCTION[normalizedVisualStyle];
	const fallbackPlan = resolveScenePlan(
		normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
	);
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
		visualStyle: normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
		provider,
		openaiApiKey,
		falApiKey,
	});
	const plannedScenes = normalizePlannedScenes(
		aiPlan,
		fallbackPlan,
		normalizedVisualStyle,
		targetDurationSeconds,
	);
	const resolvedSceneCount = plannedScenes.length;
	const cameraExamples = CAMERA_ANGLES.join(" / ");
	const planInstructions = plannedScenes
		.map(
			(scene) =>
				`- Scene ${scene.order}: ${scene.goal}, target duration ${scene.duration}s, intent=${scene.intent}, energy=${scene.energy}, ambience=${scene.ambience}`,
		)
		.join("\n");
	const narrativeStructureInstruction = usesNarrativeArc(normalizedVisualStyle)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: `STRUCTURE:
ATMOSPHERE -> SPATIAL DETAIL -> EMOTIONAL SHIFT`;
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArc(normalizedVisualStyle)
				? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms`
				: `If tone is serious or dramatic:
- No modern references unless the user's prompt explicitly asks for them
- Stay grounded in concrete sensory detail
- For atmospheric presets, prefer visual precision and emotional coherence over explanation`
			: "";

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${audioModeInstruction}

${presetInstruction}

${characterInstruction}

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
${NARRATION_FEW_SHOT}

${GLOBAL_NARRATION_RULES}

${SCENE_CONTINUITY_RULES}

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
- Freeze one decisive instant with a readable action or reaction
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
- Prefer one clean motion idea over multiple competing camera instructions
- Use clear verbs like push in, whip pan, crane down, snap zoom, orbit, reveal, recoil, turn, collapse, enter
- Make the motion feel physically filmable from the still image
- The move must reflect the planned intent and energy of the scene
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
		});
		parsed = tryParseJson<ParsedDecomposeResponse>(retryRaw);
	}

	if (!parsed) {
		return {
			scenes: buildFakeDecomposition({
				prompt,
				style,
				plannedScenes,
			}),
		};
	}

	const scenes: DecomposedScene[] = plannedScenes.map((plannedScene, index) => {
		const s = parsed.scenes?.[index];
		const fallbackScene = buildFallbackSceneContent(
			prompt,
			plannedScene,
			style,
		);
		const narration = s?.narration?.trim() || fallbackScene.narration;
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
					imagePrompt: s?.imagePrompt ?? fallbackScene.imagePrompt,
				},
				{ style, character, visualStyle, sourcePrompt: prompt },
			),
			videoPrompt: resolveVideoPrompt(
				{
					videoPrompt: s?.videoPrompt ?? fallbackScene.videoPrompt,
				},
				{ visualStyle: normalizedVisualStyle },
			),
			duration,
		};
	});

	return { scenes };
}
