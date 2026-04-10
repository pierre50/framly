import type {
	SceneCountOption,
	TargetDurationOption,
	VideoAudioMode,
	VideoCharacter,
	VideoLanguage,
	VideoSubcategory,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	detectTransformProfile,
	getTransformContinuityPack,
	resolveTransformScenePlan,
} from "./transformProfiles";

export type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export interface PromptContinuityPack {
	continuityFocus: string;
	requiredElements: string[];
	forbiddenElements: string[];
	imageTemplate: string;
	videoTemplate: string;
}

export interface PlannedScene {
	order: number;
	duration: 5 | 7 | 10;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
}

export interface ParsedPlanScene {
	order?: number;
	duration?: number;
	goal?: string;
	intent?: string;
	energy?: string;
	ambience?: string;
}

export interface ParsedPlanResponse {
	sceneCount?: number;
	scenes?: ParsedPlanScene[];
}

export const TONE_INSTRUCTION: Record<VideoTone, string> = {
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

export const GLOBAL_NARRATION_RULES = `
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
  "trésorerie épuisée en 8 mois, fondateur rachète ses parts, 40 employés licenciés le même jour"
  instead of
  "tout s'effondre", "la situation devient critique"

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

export const SCENE_CONTINUITY_RULES = `
SCENE CONTINUITY RULES (CRITICAL):

- The scenes must feel connected, not like interchangeable examples
- Scene 1 must hook immediately with the clearest surprising fact, tension, or visual contradiction
- Each next scene must add a NEW beat:
  cause, proof, escalation, contrast, consequence, or payoff
- Do not restate the same idea with different wording
- Never use the same specific event, date, person, fact, or mechanism in more than one scene — even across different framings (hook vs. climax, cause vs. consequence). Each concrete anchor must appear exactly once across the full script
- The final scene must resolve, reframe, or land with a memorable takeaway
- Build visible progression across scenes:
  tighter stakes, clearer mechanism, stronger evidence, or more intense atmosphere
`;

export const LANGUAGE_INSTRUCTION: Record<VideoLanguage, string> = {
	fr: "Write the narration in French. Write image prompts and video prompts in English.",
	en: "Write narration, image prompts, and video prompts in English.",
};

export const AUDIO_MODE_INSTRUCTION: Record<VideoAudioMode, string> = {
	narration: `
AUDIO MODE: NARRATION

- The narration will be spoken aloud
- Keep the wording natural, direct, and easy to voice
- Favor short spoken sentences over literary prose
`,
	none: `
AUDIO MODE: NO NARRATION

- There will be no voice over
- Still write scene narration text for structure, editing, and optional subtitles
- Follow the same narration length targets as voice-over mode
- Favor visual beats, scene ideas, and short on-screen-text-friendly phrasing
`,
};

export const PRESET_INSTRUCTION: Record<CanonicalVisualStyle, string> = {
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

export const CHARACTER_DESCRIPTION: Record<VideoCharacter, string | null> = {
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
		"CHARACTER SHEET. Identity: the same medieval knight in every scene. Age: adult male. Build: strong upright bearing, heroic but realistic proportions. Armor and clothing: always the same historically grounded polished plate armor over chainmail with a dark surcoat, battle-worn but noble. Head: face visible when possible, otherwise the same matching helmet. Style: historical medieval realism, strong heroic silhouette. Non-negotiable consistency: keep the same armor language, surcoat, realistic materials, and overall knight silhouette. Forbidden variations: do not turn him into a fantasy paladin, do not add glowing magic effects, oversized weapons, decorative fantasy armor, or non-medieval design elements",
};

const MODERN_CHARACTERS = new Set<VideoCharacter>([
	"everyman",
	"scientist",
	"astronaut",
]);

export const CAMERA_ANGLES = [
	"extreme close-up on face, eyes sharp",
	"low-angle shot looking up, dramatic sky behind",
	"Dutch tilt angle, sense of unease",
	"over-the-shoulder shot, depth in background",
];

export const NARRATION_FEW_SHOT = `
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

export const VIDEO_PROMPT_FEW_SHOT = `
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

function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function includesSearchPhrase(text: string, phrase: string): boolean {
	const haystack = ` ${normalizeSearchText(text)} `;
	const needle = ` ${normalizeSearchText(phrase)} `;
	return haystack.includes(needle);
}

function includesAnySearchPhrase(text: string, phrases: string[]): boolean {
	return phrases.some((phrase) => includesSearchPhrase(text, phrase));
}

export function isHistoricalTopic(prompt: string): boolean {
	const normalized = normalizeSearchText(prompt);

	return (
		/\b\d{3,4}\b/.test(normalized) ||
		includesAnySearchPhrase(normalized, [
			"empire",
			"rome",
			"romain",
			"romaine",
			"historical",
			"history",
			"histoire",
			"antique",
			"middle age",
			"moyen age",
			"medieval",
			"roi",
			"reine",
			"empereur",
			"revolution",
			"guerre",
			"napoleon",
			"samurai",
			"barbares",
			"apres j c",
			"avant j c",
			"after christ",
			"bc",
			"ad",
		])
	);
}

export function buildCharacterInstruction(
	prompt: string,
	character: VideoCharacter,
	tone: VideoTone,
): string {
	const characterDesc = CHARACTER_DESCRIPTION[character];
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

export function usesNarrativeArc(visualStyle: CanonicalVisualStyle): boolean {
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
			if (intent === "hook") return "first entry into the forbidden or unfamiliar space, threshold tension, first sensory detail lands hard";
			if (intent === "payoff" || intent === "climax") return "shocking discovery, one explosive reveal that pays off the entire buildup";
			if (intent === "escalation" || intent === "reveal") return "isolation closing in, something feels wrong, one alarming detail raises the stakes";
			return "cautious first-person exploration, one new space or object discovered, unease growing";
		case "dreamcore":
			if (intent === "hook") return "nostalgic space encountered for the first time — soft threshold light, barely-wrong stillness, memory not yet formed";
			if (intent === "payoff" || intent === "release") return "memory dissolves — unresolved drift, the dream does not end cleanly, emotionally suspended without closure";
			if (intent === "distortion" || intent === "escalation") return "wrongness deepens — familiar shapes losing meaning, emotional dislocation intensifying without explanation";
			return "soft haze, pastel emptiness, nostalgic stillness, emotionally loaded silence";
		case "liminal":
			if (intent === "hook") return "familiar empty architecture — eerie normality, fluorescent hum, nothing obviously wrong yet";
			if (intent === "payoff" || intent === "release") return "wrongness crystallizes — the familiar space has become impossible, no logical exit, suspended forever";
			if (intent === "distortion" || intent === "escalation") return "wrongness confirmed — something is off about this specific space, familiarity breaking down";
			return "fluorescent quiet, empty transitional architecture, eerie familiarity, suspended time";
		case "weirdcore":
			if (intent === "hook") return "first wrong sign or broken rule — one coherent contradiction, world feels subtly off but readable";
			if (intent === "payoff" || intent === "release") return "full broken world — the wrongness is everywhere, coherent chaos fully revealed, no normal left";
			if (intent === "distortion" || intent === "escalation") return "contradiction spreads — second broken rule compounds the first, reality losing grip scene by scene";
			return "broken symbolism, strange signage, uncanny childlike wrongness, coherent visual confusion";
		case "analog_horror":
			if (intent === "hook") return "normal-looking document — barely wrong in one detail, unease not yet readable, institutional calm";
			if (intent === "payoff" || intent === "climax") return "dread confirmed — the threat is real, evidence undeniable, too late to look away";
			if (intent === "escalation" || intent === "reveal") return "anomaly pattern forming — threat implied more clearly, wrongness accumulating across documents";
			return "degraded media evidence, surveillance dread, ominous realism, threat barely visible";
		case "archive_vhs":
			if (intent === "hook") return "recovered document — dated footage, institutional context established, something worth recording";
			if (intent === "payoff" || intent === "climax") return "the recording reveals its final implication — what was documented, what it means, what cannot be unseen";
			if (intent === "escalation" || intent === "reveal") return "document deepens — archived detail becomes more significant, implication grows";
			return "dated documentary texture, recovered footage realism, archival wear, institutional unease";
		case "ps2":
			if (intent === "hook") return "level entrance — familiar retro geometry, fog ahead, an explorable space opening up";
			if (intent === "payoff" || intent === "climax") return "uncanny discovery — the landmark reveals something wrong about this level, boss-room logic";
			if (intent === "exploration") return "navigating deeper — low-poly route unfolds, retro emptiness with one memorable detail ahead";
			return "foggy retro 3D emptiness, low-poly nostalgia, explorable digital solitude";
		case "disposable_film":
			if (intent === "hook") return "first candid flash — spontaneous energy, social moment still forming, memory not yet fixed";
			if (intent === "payoff" || intent === "climax") return "crystallizing image — the flash captures something that cannot be unseen, memory burns in";
			if (intent === "escalation") return "lived beat deepens — another flash, another real moment, the night is still going";
			return "flash-lit candid realism, grain, imperfect memory, lived-in spontaneity";
		case "editorial":
			if (intent === "hook") return "mood established — sculpted opening light, subject introduced with intention, premium atmosphere";
			if (intent === "payoff" || intent === "climax") return "peak composition — maximum styling payoff, the image earns its place in a magazine";
			if (intent === "escalation") return "styling evolves — silhouette, texture, or light intensifies, the subject commands more presence";
			return "sculpted light, premium styling, strong silhouette, magazine-grade control";
		case "none":
		default:
			return usesNarrativeArc(visualStyle)
				? "clear readable tension, grounded realism, strong contrast, decisive visual storytelling"
				: "readable atmosphere, clean depth, strong subject separation, emotionally coherent mood";
	}
}

const SUBCATEGORY_GOAL_SETS: Partial<
	Record<VideoSubcategory, Record<number, string[]>>
> = {
	pov_urbex_exploration: {
		1: ["Shocking reveal"],
		2: ["Entry into the forbidden space", "Shocking reveal"],
		3: ["Entry into the forbidden space", "Deeper exploration, something feels wrong", "Shocking reveal"],
		4: ["Entry into the forbidden space", "Exploration, first discovery", "Tension rises, wrongness confirmed", "Shocking reveal"],
		5: ["Entry into the forbidden space", "First corridor, first detail", "Deeper room, unexpected find", "Isolation peaks, danger signal", "Shocking reveal"],
		6: ["Entry into the forbidden space", "First corridor", "Unexpected space", "Strange clue or wrongness", "Tension peaks, danger clear", "Shocking reveal"],
		7: ["Entry into the forbidden space", "First corridor", "Unexpected space", "Strange clue", "Something is wrong", "Tension peaks", "Shocking reveal"],
	},
	historical_empire_decline: {
		3: ["Imperial power at its peak — the first crack appears", "Systematic decay accelerates — institutions fail", "Final collapse — control lost permanently"],
		4: ["Imperial power at its peak — first crack", "Frontier strain, military overreach visible", "Administration and supply break down", "Final collapse — power transferred or vanished"],
		5: ["Imperial power at its peak", "Frontier pressure, first military failures", "Taxation and administration breaking", "Authority visibly evaporating", "Final collapse — a new power fills the void"],
		6: ["Imperial power at its peak", "Frontier stretched too far", "Military overreach, treasury draining", "Barbarian incursions or provincial revolts", "Authority collapses in practice", "Power transfers — empire ends"],
		7: ["Imperial power at its peak", "First crack — frontier crisis", "Military overreach confirmed", "Treasury and administration failing", "Provincial rebellions multiply", "Central authority dissolves", "Power transfers — a new world begins"],
	},
	historical_battle_turning_point: {
		3: ["Battle lines set — terrain and stakes", "The decisive tactical shift", "Aftermath — who won and why it changed history"],
		4: ["Forces face off — terrain and tactics", "First exchange — momentum established", "The decisive turning point", "Aftermath — permanent consequence"],
		5: ["Forces face off — terrain and stakes", "Opening moves — momentum shifts", "Crisis point — one side breaks", "The decisive breakthrough", "Aftermath — the world changed"],
		6: ["Forces face off", "Opening exchanges", "A flank breaks or commander falls", "Crisis — one side collapses", "The decisive breakthrough", "Aftermath and consequences"],
		7: ["Forces face off", "Opening exchanges", "Flanking move or tactical trap", "Crisis — one side collapses", "Breakthrough accelerates", "Rout or surrender", "Aftermath and long-term consequence"],
	},
	science_disaster_process: {
		3: ["Normal state — invisible risk building", "Trigger — first system fails, chain reaction starts", "Unstoppable cascade — final catastrophic outcome"],
		4: ["Normal state — invisible risk", "Trigger event — first failure", "Chain reaction beyond control", "Final catastrophic outcome"],
		5: ["Normal state — invisible risk", "Trigger event", "First system fails visibly", "Cascade — failures compound", "Final catastrophic outcome"],
		6: ["Normal state", "Pressure builds invisibly", "Trigger — first crack", "Chain reaction — failures multiply", "Cascade beyond control", "Final catastrophic outcome"],
		7: ["Normal state", "Pressure builds", "Trigger event", "First system breaks", "Cascade begins", "Point of no return", "Final catastrophic outcome"],
	},
	science_chain_reaction: {
		3: ["Initial cause — condition set", "Reaction 1 triggers reaction 2", "Final consequence — the scale surprises"],
		4: ["Initial cause", "First reaction visible", "Second reaction amplifies the first", "Final consequence — magnitude lands"],
		5: ["Initial cause", "First reaction", "Second reaction — scale increases", "Third — critical threshold crossed", "Final consequence"],
		6: ["Initial cause", "Reaction 1", "Reaction 2", "Reaction 3 — threshold crossed", "Reaction 4 — unstoppable", "Final consequence"],
		7: ["Initial cause", "Reaction 1", "Reaction 2", "Reaction 3", "Reaction 4 — threshold", "Reaction 5 — unstoppable", "Final consequence"],
	},
	body_survival_breakdown: {
		3: ["Body under stress — first visible symptoms", "Depletion deepens — improvisation fails", "Critical threshold — survival in doubt"],
		4: ["Body under stress — first symptoms", "Reserves depleting — performance drops", "Critical depletion — survival mode", "Final threshold — collapse or escape"],
		5: ["Body under stress", "First depletion signals", "Reserves failing — improvisation", "Critical depletion — desperation", "Final state — collapse or survival"],
	},
	mental_perception_drift: {
		3: ["Normal state — first wrongness slips in", "Perception slipping — distortion visible", "Full drift — reality unmoored"],
		4: ["Normal state — first wrongness", "Distortion deepens — trust breaks", "Perception collapsing", "Full drift — no return to normal"],
		5: ["Normal state — first wrongness", "Isolation sets in", "Distortion accelerates", "Perception collapses", "New abnormal becomes the only reality"],
	},
	analog_horror_recovered_threat: {
		3: ["Normal-looking document — subtle anomaly spotted", "Evidence reviewed — implied threat becomes clearer", "Final record — something was definitely there"],
		4: ["Normal-looking document — subtle anomaly", "Anomaly confirmed — threat implied", "Evidence chain — the threat had a pattern", "Final record — too late to ignore"],
		5: ["Normal-looking document", "First anomaly", "Second anomaly — pattern emerging", "Threat implied — timeline established", "Final record — what it means"],
	},
	what_if_world_simulation: {
		3: ["Changed premise revealed immediately", "First visible world consequence", "Second-order consequence — world fully altered"],
		4: ["Changed premise revealed immediately", "First world consequence", "Second consequence — ripple effect visible", "Final state — the world this creates"],
		5: ["Changed premise revealed", "Immediate consequence", "Second-order effect", "Third consequence — world unrecognizable", "Final state"],
	},
	what_if_historical_divergence: {
		3: ["The changed decision — alternate moment established", "First divergence — institutions or power shifts", "The alternate world this created"],
		4: ["The changed decision", "First institutional divergence", "Material world visible consequence", "Final alternate reality"],
		5: ["The changed decision", "First political consequence", "Material world changes", "Social and cultural divergence", "Final alternate world state"],
	},
	documentary_hidden_labor: {
		3: ["The polished result — what nobody sees", "Hidden labor revealed — who actually does this", "Scale and cost — the invisible system exposed"],
		4: ["The polished result — what nobody sees", "First hidden layer — workers and logistics", "Deeper hidden system — scale and repetition", "The human cost — what this labor demands"],
		5: ["Polished result shown", "First hidden layer", "Second hidden layer", "Scale of the invisible system", "The human cost and stakes"],
	},
};

interface DiscoveryRevealPayload {
	entryBeat: string;
	firstDiscovery: string;
	deepDiscovery: string;
	dangerSignal: string;
	accessClue: string;
	payoffReveal: string;
}

type StoryPlanFamily =
	| "discovery_reveal"
	| "system_consequence"
	| "evidence_uncovering"
	| "default";

function resolveStoryPlanFamily(
	visualStyle: CanonicalVisualStyle,
	subCategory?: VideoSubcategory | null,
): StoryPlanFamily {
	if (subCategory === "pov_urbex_exploration") return "discovery_reveal";
	if (
		subCategory === "science_disaster_process" ||
		subCategory === "science_chain_reaction" ||
		subCategory === "what_if_world_simulation" ||
		subCategory === "what_if_historical_divergence" ||
		subCategory === "historical_empire_decline"
	) {
		return "system_consequence";
	}
	if (
		subCategory === "documentary_hidden_labor" ||
		subCategory === "analog_horror_recovered_threat"
	) {
		return "evidence_uncovering";
	}
	if (visualStyle === "pov") return "discovery_reveal";
	return "default";
}

function inferDiscoveryRevealPayload(prompt: string): DiscoveryRevealPayload {
	const normalized = normalizeSearchText(prompt);
	const wantsMonster = includesAnySearchPhrase(normalized, [
		"monster",
		"monstre",
		"creature",
		"creature presence",
		"beast",
		"entity",
		"shadow entity",
	]);
	const wantsTreasure = includesAnySearchPhrase(normalized, [
		"treasure",
		"tresor",
		"cache",
		"gold",
		"jewelry",
		"bijoux",
		"artifact",
		"artefact",
	]);

	if (
		includesAnySearchPhrase(normalized, [
			"titanic",
			"ocean liner",
			"shipwreck",
			"wreck",
			"sunken ship",
			"paquebot",
		])
	) {
		if (wantsMonster) {
			return {
				entryBeat:
					"the abandoned Titanic service corridor, flashlight catching salt-stained brass and wet wood paneling",
				firstDiscovery:
					"a ruined first-class salon with overturned chairs and one untouched silver object still gleaming",
				deepDiscovery:
					"the grand staircase emerging from darkness, too intact and too still for a dead ship",
				dangerSignal:
					"a boiler-room grating shaking softly as a massive shadow moves behind steam and black water",
				accessClue:
					"a sealed iron hatch marked with fresh scratches and a corridor leading straight toward it",
				payoffReveal:
					"the hatch opening onto a flooded boiler room where a huge living presence moves in the beam of the flashlight",
			};
		}

		if (wantsTreasure) {
			return {
				entryBeat:
					"the abandoned Titanic corridor, flashlight spill revealing salt-stained brass, peeling wallpaper, and water damage",
				firstDiscovery:
					"a destroyed luxury salon with rotting wood paneling and one untouched silver service piece still in place",
				deepDiscovery:
					"the grand staircase rising out of darkness, black water reflecting carved banisters and collapsed chandeliers",
				dangerSignal:
					"an eerily dry section of corridor with luggage tags and footprints where the sea should have erased everything",
				accessClue:
					"a sealed first-class door with a dry brass handle, intact key tag, and no corrosion around the lock",
				payoffReveal:
					"an intact first-class suite with jewelry case, silverware, and untouched luggage frozen as if the sinking never reached it",
			};
		}

		return {
			entryBeat:
				"the abandoned Titanic corridor, flashlight spill revealing salt-stained brass, peeling wallpaper, and standing black water",
			firstDiscovery:
				"a destroyed first-class salon with collapsed furniture, rotting wood paneling, and one object still impossibly untouched",
			deepDiscovery:
				"the grand staircase emerging from darkness, too preserved and too silent to belong to a wreck",
			dangerSignal:
				"an unnaturally intact stretch of corridor where the air feels dry and every sound suddenly stops",
			accessClue:
				"a sealed first-class door with polished brass, untouched luggage, and a dining cart waiting outside",
			payoffReveal:
				"an intact first-class suite beyond the sealed door, table still set and luggage untouched as if time stopped before the sinking",
		};
	}

	if (
		includesAnySearchPhrase(normalized, [
			"hospital",
			"asylum",
			"hopital",
			"sanatorium",
		])
	) {
		return {
			entryBeat:
				"the abandoned medical corridor, flashlight sliding across chipped tiles and dead operating lights",
			firstDiscovery:
				"an examination room left half-prepared with rusted instruments and one object still unnervingly clean",
			deepDiscovery:
				"a surgery wing or patient ward that feels preserved instead of ruined",
			dangerSignal:
				"a locked door with recent marks, power where there should be none, or a monitor flickering alone",
			accessClue:
				"a sealed operating room or archive door connected to the strange signal",
			payoffReveal:
				wantsMonster
					? "an active operating space or hidden ward where something living still moves under the emergency light"
					: "a preserved operating room or patient archive left untouched behind the sealed door",
		};
	}

	if (includesAnySearchPhrase(normalized, ["hotel", "palace", "resort"])) {
		return {
			entryBeat:
				"the abandoned hotel corridor, flashlight catching carpet rot, peeling wallpaper, and closed luxury doors",
			firstDiscovery:
				"a ruined lobby or suite entrance with one personal object left in perfect condition",
			deepDiscovery:
				"a grand stairwell or ballroom still holding its shape under dust and silence",
			dangerSignal:
				"an upper hallway where the decay stops too abruptly and every door looks recently touched",
			accessClue:
				"a locked premium suite or staff-only door tied to the strange untouched detail",
			payoffReveal:
				wantsTreasure
					? "a preserved suite full of valuables and luggage no one ever came back for"
					: wantsMonster
						? "a preserved suite hiding a presence that should not still be there"
						: "a preserved suite or ballroom untouched behind the locked door, frozen in impossible stillness",
		};
	}

	return {
		entryBeat:
			"the first forbidden corridor, flashlight landing on decay, dust, and the texture of abandonment",
		firstDiscovery:
			"a new ruined room with one object or detail that feels too intact to belong there",
		deepDiscovery:
			"a larger space deeper inside the site where the place starts feeling preserved instead of dead",
		dangerSignal:
			"an alarming sign that something is wrong here beyond ordinary decay",
		accessClue:
			"a sealed door, strange symbol, or hidden passage clearly pointing toward the final discovery",
		payoffReveal:
			wantsMonster
				? "the hidden space finally opening onto a living presence or impossible threat"
				: wantsTreasure
					? "the hidden space finally revealing a cache of valuables or preserved artifacts"
					: "the hidden space finally opening onto a preserved room or object that should not still exist",
	};
}

function buildDiscoveryRevealGoals(
	payload: DiscoveryRevealPayload,
	sceneCount: number,
): string[] {
	const goalsByCount: Record<number, string[]> = {
		1: [`Final reveal — ${payload.payoffReveal}`],
		2: [
			`Entry — ${payload.entryBeat}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
		3: [
			`Entry — ${payload.entryBeat}`,
			`Access clue — ${payload.accessClue}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
		4: [
			`Entry — ${payload.entryBeat}`,
			`First discovery — ${payload.firstDiscovery}`,
			`Access clue — ${payload.accessClue}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
		5: [
			`Entry — ${payload.entryBeat}`,
			`First discovery — ${payload.firstDiscovery}`,
			`Wrongness confirmed — ${payload.dangerSignal}`,
			`Access clue — ${payload.accessClue}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
		6: [
			`Entry — ${payload.entryBeat}`,
			`First discovery — ${payload.firstDiscovery}`,
			`Deeper discovery — ${payload.deepDiscovery}`,
			`Wrongness confirmed — ${payload.dangerSignal}`,
			`Access clue — ${payload.accessClue}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
		7: [
			`Entry — ${payload.entryBeat}`,
			`First discovery — ${payload.firstDiscovery}`,
			`Deeper discovery — ${payload.deepDiscovery}`,
			`Tension rising — ${payload.dangerSignal}`,
			`Access clue — ${payload.accessClue}`,
			`Threshold breached — approach to ${payload.payoffReveal}`,
			`Final reveal — ${payload.payoffReveal}`,
		],
	};

		return goalsByCount[sceneCount] ?? goalsByCount[5] ?? [];
	}

function buildStoryDrivenGoals(
	prompt: string,
	visualStyle: CanonicalVisualStyle,
	sceneCount: number,
	subCategory?: VideoSubcategory | null,
): string[] | null {
	switch (resolveStoryPlanFamily(visualStyle, subCategory)) {
		case "discovery_reveal":
			return buildDiscoveryRevealGoals(
				inferDiscoveryRevealPayload(prompt),
				sceneCount,
			);
		case "system_consequence":
		case "evidence_uncovering":
		case "default":
		default:
			return null;
	}
}

export function resolveScenePlan(
	prompt: string,
	visualStyle: CanonicalVisualStyle,
	targetDurationSeconds?: TargetDurationOption,
	sceneCount?: SceneCountOption,
	subCategory?: VideoSubcategory | null,
): PlannedScene[] {
	if (
		visualStyle === "construction" ||
		visualStyle === "before_after" ||
		visualStyle === "restoration" ||
		visualStyle === "makeover"
	) {
		return resolveTransformScenePlan(
			detectTransformProfile(prompt),
			targetDurationSeconds,
			sceneCount,
		);
	}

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

	const subcategoryGoals = subCategory
		? (SUBCATEGORY_GOAL_SETS[subCategory]?.[durations.length] ?? null)
		: null;
	const storyDrivenGoals = buildStoryDrivenGoals(
		prompt,
		visualStyle,
		durations.length,
		subCategory,
	);
	const goalsByStyle = usesNarrativeArc(visualStyle)
		? narrativeGoalSets
		: atmosphericGoalSets;
	const goals =
		storyDrivenGoals ??
		subcategoryGoals ??
		goalsByStyle[durations.length] ??
		goalsByStyle[4] ??
		[];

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

export function getPlanningBiasInstruction(
	visualStyle: CanonicalVisualStyle,
): string {
	switch (visualStyle) {
		case "historical":
			return "For historical explainers, prefer actor -> cause -> escalation -> consequence -> takeaway.";
		case "science":
			return "For science explainers, prefer symptom or hook -> mechanism -> consequence -> takeaway.";
		case "documentary":
			return "For documentary topics, prefer real-world observation -> process -> proof -> payoff.";
		case "construction":
			return "For construction topics, prefer initial site -> groundwork -> build structure -> finishing -> final reveal.";
		case "before_after":
			return "For before/after topics, prefer ugly or plain initial state -> key transformation beats -> satisfying final contrast.";
		case "restoration":
			return "For restoration topics, prefer damaged state -> repair detail -> renewal -> final restored object.";
		case "makeover":
			return "For makeover topics, prefer ordinary state -> upgrade beats -> polished final reveal.";
		case "what_if":
			return "For what-if topics, open immediately on the changed premise, then escalate the visible consequences.";
		case "mashup":
			return "For mashups, make the impossible crossover obvious immediately, then escalate the collision cleanly.";
		case "absurd":
			return "For absurd topics, use setup -> escalation -> punchline rather than explanatory beats.";
		case "body":
			return "For body-feeling topics, move through concrete physical symptoms and visible bodily consequences.";
		case "mental":
			return "For mental-state topics, move through perception shifts, isolation, emotional escalation, or dissociation.";
		case "pov":
			return "For POV topics, make each beat feel immediate, sensory, and directly experienced by the viewer.";
		case "dreamcore":
			return "For dreamcore, build soft spatial drift: nostalgic space entry → emotional deepening → unresolved release. Never add narrative cause-effect.";
		case "liminal":
			return "For liminal, progress through architectural wrongness: empty familiar space → one wrong detail noticed → wrongness confirmed → uneasy release.";
		case "weirdcore":
			return "For weirdcore, escalate coherent broken logic: one wrong sign → second broken rule → contradiction multiplies → broken world fully revealed.";
		case "analog_horror":
			return "For analog horror, build an evidence chain: normal-looking document → first anomaly → threat implied → dread confirmed. Never show the threat directly.";
		case "archive_vhs":
			return "For archive VHS, follow documentary tape logic: recorded context → key documented moment → strange implication → what it means.";
		case "ps2":
			return "For PS2 nostalgia, guide through a forgotten level: entrance area → navigation → memorable landmark → uncanny discovery or boss-room reveal.";
		case "disposable_film":
			return "For disposable film, build a memory sequence: candid flash moment → lived social beat → emotionally resonant detail → crystallizing final image.";
		case "editorial":
			return "For editorial, build a composed visual sequence: mood establishment → styling evolution → peak composition → premium payoff.";
		case "none":
		default:
			return "Prefer the clearest short-form progression for the user's prompt.";
	}
}

export function normalizePlannedScenes(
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

export function buildPromptContinuityPack(
	prompt: string,
	visualStyle: CanonicalVisualStyle,
	subCategory?: VideoSubcategory | null,
): PromptContinuityPack {
	switch (visualStyle) {
		case "none":
			return {
				continuityFocus:
					"Keep the user's topic legible and progressively stronger scene by scene without drifting into a niche aesthetic they did not request.",
				requiredElements: [
					"one concrete visible beat per scene",
					"clear hook, development, and landing",
					"direct non-generic spoken wording",
				],
				forbiddenElements: [
					"poetic filler",
					"style contamination from unrelated presets",
					"repeating the same idea with different wording",
				],
				imageTemplate:
					"camera angle + dominant real subject + visible action or proof + environment detail + 2 concrete clues + grounded mood",
				videoTemplate:
					"one readable move that reveals the next concrete beat cleanly",
			};
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return getTransformContinuityPack(
				detectTransformProfile(prompt),
				visualStyle,
			);
		case "historical":
			if (subCategory === "historical_battle_turning_point") {
				return {
					continuityFocus:
						"Keep terrain, formations, and command logic consistent. Each scene must show a distinct tactical moment — never the same beat twice.",
					requiredElements: [
						"terrain, formation, or command decision visible",
						"clear momentum shift between scenes",
						"named forces, generals, or decisive locations when possible",
					],
					forbiddenElements: [
						"generic war symbol without tactical logic",
						"fantasy armor or anachronistic weapons",
						"vague 'battle rages' language",
					],
					imageTemplate:
						"camera angle + specific terrain or formation detail + command or tactical beat + visible momentum shift + period-accurate atmosphere",
					videoTemplate:
						"one urgent battlefield move revealing a decisive tactical shift, breakthrough, or collapse",
				};
			}
			if (subCategory === "historical_empire_decline") {
				return {
					continuityFocus:
						"Each scene must show a different system breaking — never repeat the same institution or mechanism.",
					requiredElements: [
						"specific failing institution, frontier, or mechanism per scene",
						"named actors, places, or dates when possible",
						"systemic logic: one failure causes the next",
					],
					forbiddenElements: [
						"vague 'empire weakens' language without a specific cause",
						"fantasy imagery or anachronistic elements",
						"repeating the same frontier or institution across scenes",
					],
					imageTemplate:
						"camera angle + specific failing institution or frontier detail + visible strain or breakdown + period-accurate material culture + grounded decay atmosphere",
					videoTemplate:
						"one escalating move revealing the next visible sign of imperial fatigue or loss of control",
				};
			}
			return {
				continuityFocus:
					"Keep era, geography, institutions, architecture, and material culture anchored to the exact historical context across scenes.",
				requiredElements: [
					"named actor, place, institution, or date when relevant",
					"historically grounded props and architecture",
					"clear causal progression scene to scene",
				],
				forbiddenElements: [
					"fantasy scale",
					"generic ancient desert ruins",
					"pseudo-biblical costumes",
					"vague collapse language without specifics",
				],
				imageTemplate:
					"camera angle + named historical beat + exact era/world details + 2 concrete props/background clues + grounded atmosphere",
				videoTemplate:
					"one documentary-feeling move revealing the next concrete historical mechanism or consequence",
			};
		case "documentary":
			return {
				continuityFocus:
					"Keep the same real-world process, environment, and tangible proof progressing coherently across scenes.",
				requiredElements: [
					"one concrete real-world proof, tool, material, gesture, or environment clue per scene",
					"clear process progression from observation to payoff",
					"spoken wording that sounds natural, direct, and non-literary",
				],
				forbiddenElements: [
					"poetic filler or vague admiration",
					"generic craft-speak without a visible action",
					"historical or fantasy clauses unless the topic is explicitly historical",
				],
				imageTemplate:
					"camera angle + visible real-world gesture or proof + tools/materials/environment detail + 2 concrete tactile clues + grounded atmosphere",
				videoTemplate:
					"one observational move revealing the next real process beat, proof, or satisfying tactile action",
			};
		case "science":
			if (subCategory === "science_disaster_process") {
				return {
					continuityFocus:
						"Each scene must show the next stage of the breakdown — never the same stage twice. The system must visibly get worse.",
					requiredElements: [
						"one distinct failure stage per scene",
						"clear physical cause-and-effect between scenes",
						"escalating scale — each failure larger than the last",
					],
					forbiddenElements: [
						"vague 'disaster happens' language without a specific mechanism",
						"repeating the same stage with different wording",
						"abstract summary without visible physical consequence",
					],
					imageTemplate:
						"camera angle + specific failure stage detail + physical rupture or collapse cue + escalating danger signal + unstoppable-feeling atmosphere",
					videoTemplate:
						"one escalating move revealing the next visible stage of the breakdown — faster and more unstable than the last",
				};
			}
			if (subCategory === "science_chain_reaction") {
				return {
					continuityFocus:
						"Each scene triggers the next. The chain must be readable — cause A produces B, B produces C. Never skip links.",
					requiredElements: [
						"one distinct reaction per scene",
						"visible causal link to the next scene",
						"scale increasing with each reaction",
					],
					forbiddenElements: [
						"reaction without a visible cause",
						"skipping reaction steps",
						"abstract wonder language without a physical mechanism",
					],
					imageTemplate:
						"camera angle + specific reaction detail + causal mechanism visible + scale or intensity cue + chain-link atmosphere",
					videoTemplate:
						"one chained reveal move carrying the viewer from this reaction directly into the next consequence",
				};
			}
			return {
				continuityFocus:
					"Keep the same mechanism unfolding clearly from symptom or hook to visible explanation and consequence.",
				requiredElements: [
					"one concrete mechanism, symptom, or reaction per scene",
					"clear cause-and-effect progression",
					"plain-language educational wording without literary filler",
				],
				forbiddenElements: [
					"vague wonder language without mechanism",
					"generic health inspiration",
					"abstract summary with no visible proof",
				],
				imageTemplate:
					"camera angle + visible mechanism or symptom + body/object/environment support + 2 concrete explanatory clues + clean educational atmosphere",
				videoTemplate:
					"one clear explanatory move revealing the next visible cause, reaction, or mechanism",
			};
		case "what_if":
			return {
				continuityFocus:
					"Keep one alternate-world divergence obvious from the opening and escalate its visible consequences without muddying the premise.",
				requiredElements: [
					"changed premise readable immediately",
					"one new visible consequence per scene",
					"high-contrast mobile readability",
				],
				forbiddenElements: [
					"generic apocalypse language without a clear divergence",
					"multiple alternate premises at once",
					"soft openings that hide the hook",
				],
				imageTemplate:
					"camera angle + immediate divergence from normal reality + visible consequence + environmental proof + strong contrast + viral readability",
				videoTemplate:
					"one hook-first move exposing the altered reality or its next consequence instantly",
			};
		case "mashup":
			return {
				continuityFocus:
					"Keep the same impossible crossover readable and coherent while each scene escalates the collision with one new strong contrast.",
				requiredElements: [
					"two worlds, eras, or symbol sets visible in the same frame logic",
					"one dominant impossible contrast per scene",
					"fast thumbnail readability",
				],
				forbiddenElements: [
					"random surreal clutter",
					"too many crossover ideas at once",
					"collisions that need explanation to be understood",
				],
				imageTemplate:
					"camera angle + world A element + world B element + one impossible shared action or setting + readable contrast + premium clarity",
				videoTemplate:
					"one sharp reveal move escalating the crossover with a single readable impossible beat",
			};
		case "absurd":
			return {
				continuityFocus:
					"Keep one absurd premise instantly understandable and escalate it through short visual twists rather than verbose explanation.",
				requiredElements: [
					"premise readable at a glance",
					"one absurd action or reaction per scene",
					"compact setup -> escalation -> punchline rhythm",
				],
				forbiddenElements: [
					"random nonsense",
					"too many unrelated weird details",
					"slow explanatory narration that kills the joke",
				],
				imageTemplate:
					"camera angle + one ridiculous but clear contradiction + visible action or reaction + uncluttered environment support + strong comic readability",
				videoTemplate:
					"one punchy move making the absurd beat obvious and escalating the joke cleanly",
			};
		case "body":
			if (subCategory === "body_survival_breakdown") {
				return {
					continuityFocus:
						"Each scene must show a new stage of physical depletion — never the same symptom twice. The body must visibly get worse.",
					requiredElements: [
						"one distinct depletion or survival signal per scene",
						"visible physical deterioration between scenes",
						"concrete bodily or environmental detail — no abstract despair",
					],
					forbiddenElements: [
						"vague 'exhaustion' language without a visible physical sign",
						"repeating the same symptom",
						"clean or comfortable environments",
					],
					imageTemplate:
						"camera angle + specific depletion signal + visible bodily strain or environmental hardship + survival improvisation detail + desperate atmosphere",
					videoTemplate:
						"one visceral move showing the next stage of physical breakdown — weaker and more desperate than the last",
				};
			}
			return {
				continuityFocus:
					"Keep the same bodily experience intensifying coherently from scene to scene.",
				requiredElements: [
					"one dominant symptom or physical sensation per scene",
					"clear escalation of intensity",
					"subjective but readable imagery",
				],
				forbiddenElements: [
					"generic explainer abstractions",
					"random surreal clutter",
					"too many simultaneous sensations in one scene",
				],
				imageTemplate:
					"camera angle + one dominant symptom or physical signal + direct sensory clue + readable environment support + grounded bodily atmosphere",
				videoTemplate:
					"one immersive move that makes the viewer feel the next bodily beat directly",
			};
		case "mental":
			if (subCategory === "mental_perception_drift") {
				return {
					continuityFocus:
						"Each scene must show perception slipping further — never the same distortion twice. Reality must feel less solid with each beat.",
					requiredElements: [
						"one distinct perception shift or distortion per scene",
						"escalating unreality — each scene more unmoored than the last",
						"concrete visual wrongness — not abstract emotional language",
					],
					forbiddenElements: [
						"clear logical narration once the drift begins",
						"repeating the same distortion",
						"explicit explanation of what is real",
					],
					imageTemplate:
						"camera angle + specific perceptual distortion detail + isolation or wrongness cue + subjective reality break + drifting unmoored atmosphere",
					videoTemplate:
						"one subjective move revealing the next layer of perception slippage — stranger and more unmoored than before",
				};
			}
			return {
				continuityFocus:
					"Keep the same perceptual or emotional experience intensifying coherently from scene to scene.",
				requiredElements: [
					"one dominant perception shift or emotional signal per scene",
					"clear escalation of intensity",
					"subjective but readable imagery",
				],
				forbiddenElements: [
					"generic explainer abstractions",
					"random surreal clutter",
					"too many simultaneous sensations in one scene",
				],
				imageTemplate:
					"camera angle + one dominant perception shift + direct emotional clue + readable environment support + grounded inner-state atmosphere",
				videoTemplate:
					"one immersive move that makes the viewer feel the next perceptual beat directly",
			};
		case "pov":
			if (subCategory === "pov_urbex_exploration") {
				return {
					continuityFocus:
						"Keep the same forbidden abandoned space coherent across scenes. Each scene must show a distinct new room or discovery — never the same spot twice. Tension escalates from entry to shocking reveal.",
					requiredElements: [
						"first-person framing — visible hands, flashlight spill, or direct POV angle",
						"one distinct new space or discovery per scene",
						"progressive escalation from curiosity to dread to payoff",
					],
					forbiddenElements: [
						"revisiting the same location or object across scenes",
						"body-symptom or perception-drift vocabulary",
						"clean, modern, or well-lit spaces — must feel abandoned and decayed",
					],
					imageTemplate:
						"camera angle + specific abandoned space detail + flashlight spill or visible hands + one strong discovery or wrongness element + forbidden exploration atmosphere",
					videoTemplate:
						"one cautious first-person move — slow turn, flashlight-led reveal, or approach toward a doorway or object",
				};
			}
			return {
				continuityFocus:
					"Keep the same first-person experience intensifying coherently from scene to scene.",
				requiredElements: [
					"immediate first-person framing",
					"clear escalation of intensity",
					"subjective but readable imagery",
				],
				forbiddenElements: [
					"generic explainer abstractions",
					"random surreal clutter",
					"too many simultaneous sensations in one scene",
				],
				imageTemplate:
					"camera angle + direct first-person focal action + immediate sensory detail + readable environment support + grounded present-tense atmosphere",
				videoTemplate:
					"one immersive first-person move that drops the viewer directly into the experience",
			};
		case "dreamcore":
			return {
				continuityFocus:
					"Keep the same nostalgic unreal softness while each scene reveals a new emotionally loaded empty-space beat.",
				requiredElements: [
					"empty or near-empty space",
					"soft nostalgic visual cue",
					"gentle emotional drift rather than hard explanation",
				],
				forbiddenElements: [
					"harsh horror threat",
					"crowded busy frames",
					"aggressive shock imagery",
				],
				imageTemplate:
					"camera angle + empty nostalgic space + soft light or pastel cue + one emotionally strange object/detail + dreamy stillness",
				videoTemplate:
					"one soft drifting move deepening the nostalgic unreal atmosphere",
			};
		case "liminal":
			return {
				continuityFocus:
					"Keep transitional architecture, emptiness, and suspended time coherent while the unease deepens gradually.",
				requiredElements: [
					"empty transitional place",
					"familiar but wrong spatial clue",
					"quiet unease over spectacle",
				],
				forbiddenElements: [
					"busy crowds",
					"loud creature reveals",
					"overdecorated surreal clutter",
				],
				imageTemplate:
					"camera angle + empty corridor/lobby/stairwell/poolroom-like space + flat or fluorescent light + one familiar-wrong detail + eerie stillness",
				videoTemplate:
					"one quiet glide revealing the next empty architectural unease beat",
			};
		case "weirdcore":
			return {
				continuityFocus:
					"Keep the broken logic memorable and readable by escalating one coherent wrongness at a time.",
				requiredElements: [
					"one impossible sign, object, or rule per scene",
					"childlike or internet-born uncanny cue",
					"clear visual readability despite the weirdness",
				],
				forbiddenElements: [
					"muddy incoherent clutter",
					"generic horror texture replacing weirdness",
					"symbol overload with no focal contradiction",
				],
				imageTemplate:
					"camera angle + one broken sign/object/rule + readable environment support + childlike uncanny clue + coherent weird contradiction",
				videoTemplate:
					"one unstable reveal move exposing the next broken-logic beat cleanly",
			};
		case "analog_horror":
			if (subCategory === "analog_horror_emergency_broadcast") {
				return {
					continuityFocus:
						"Keep the broadcast framing consistent. Each scene must degrade the official tone further — instructions become wrong, signal breaks, the threat underneath leaks through.",
					requiredElements: [
						"official broadcast or emergency framing per scene",
						"one signal degradation or wrong instruction per scene",
						"implied threat growing underneath the official tone",
					],
					forbiddenElements: [
						"direct monster or gore reveal",
						"clean modern video production look",
						"abandoning the broadcast logic mid-piece",
					],
					imageTemplate:
						"camera angle + broadcast or emergency alert frame + official text or graphic slightly wrong + signal degradation cue + institutional dread atmosphere",
					videoTemplate:
						"one broadcast-style interrupted move — reframe, signal break, or static cut revealing the next wrong instruction or hidden threat",
				};
			}
			return {
				continuityFocus:
					"Keep the piece feeling like degraded evidence while each scene adds one stronger clue or implied threat.",
				requiredElements: [
					"document or surveillance credibility",
					"one concrete clue or anomaly per scene",
					"threat implied more than shown",
				],
				forbiddenElements: [
					"gore-first spectacle",
					"clean glossy cinematography",
					"monster overload with no evidence logic",
				],
				imageTemplate:
					"camera angle + degraded media evidence + one anomaly or almost-visible threat + institutional or surveillance clue + ominous realism",
				videoTemplate:
					"one archival or surveillance move revealing the next clue with creeping dread",
			};
		case "archive_vhs":
			return {
				continuityFocus:
					"Keep found-footage or recorded-document credibility while each scene reveals one more archival clue or strange detail.",
				requiredElements: [
					"recorded-document feel",
					"dated media clue per scene",
					"clear recovered-footage readability",
				],
				forbiddenElements: [
					"fashion-gloss polish",
					"timeless generic cinematography",
					"unmotivated horror escalation",
				],
				imageTemplate:
					"camera angle + archival or broadcast frame + dated media clue + one clear reveal + documentary wear + recovered-footage realism",
				videoTemplate:
					"one tape-like documentary move revealing the next archived clue or moment",
			};
		case "ps2":
			return {
				continuityFocus:
					"Keep the same explorable retro game-space logic while each scene opens a new uncanny low-poly zone.",
				requiredElements: [
					"retro game-space readability",
					"fog, low-poly, or level-design cue",
					"one new explorable beat per scene",
				],
				forbiddenElements: [
					"modern glossy realism",
					"overly detailed photoreal clutter",
					"horror gore replacing game-space mood",
				],
				imageTemplate:
					"camera angle + low-poly explorable space + fog or retro texture cue + one odd landmark or level-design feature + empty playable mood",
				videoTemplate:
					"one old-game drift revealing the next empty retro level beat",
			};
		case "disposable_film":
			return {
				continuityFocus:
					"Keep the candid memory feeling alive while each scene feels like another imperfect but vivid captured moment.",
				requiredElements: [
					"flash, grain, candid, or memory imperfection cue",
					"lived-in real moment",
					"spontaneous emotional readability",
				],
				forbiddenElements: [
					"overcontrolled studio polish",
					"abstract empty symbolism",
					"staged ad-like perfection",
				],
				imageTemplate:
					"camera angle + candid real moment + flash/grain/imperfect framing cue + lived-in detail + vivid memory atmosphere",
				videoTemplate:
					"one loose handheld move revealing the next candid memory beat",
			};
		case "editorial":
			return {
				continuityFocus:
					"Keep premium styling and image control coherent while each scene sharpens silhouette, texture, attitude, or reveal.",
				requiredElements: [
					"strong styling intention",
					"one dominant premium visual beat per scene",
					"controlled image hierarchy",
				],
				forbiddenElements: [
					"documentary messiness unless intentional",
					"VHS or retro degradation",
					"generic stock-photo phrasing",
				],
				imageTemplate:
					"camera angle + styled subject + sculpted light + one strong texture/silhouette clue + premium environment support + magazine-grade control",
				videoTemplate:
					"one controlled polished move revealing the next styling or silhouette beat",
			};
		default:
			return {
				continuityFocus:
					"Keep the same world logic, subject identity, and escalation coherent across scenes.",
				requiredElements: [
					"one dominant beat per scene",
					"clear scene-to-scene progression",
				],
				forbiddenElements: ["generic filler", "contradictory imagery"],
				imageTemplate:
					"camera angle + dominant subject + visible action + clear environment + concrete details + mood",
				videoTemplate: "one clear camera move tied to the scene beat",
			};
	}
}

export function buildSceneContinuityContext(
	plannedScenes: PlannedScene[],
	index: number,
	visualStyle: CanonicalVisualStyle,
): string {
	const current = plannedScenes[index];
	if (!current) return "";

	const previousGoal = index > 0 ? plannedScenes[index - 1]?.goal : null;
	const nextGoal =
		index < plannedScenes.length - 1 ? plannedScenes[index + 1]?.goal : null;

	return [
		`Current scene goal: ${current.goal}.`,
		`Current intent: ${current.intent}.`,
		`Current ambience: ${current.ambience}.`,
		previousGoal ? `Previous scene: ${previousGoal}.` : null,
		nextGoal ? `Next scene: ${nextGoal}.` : null,
		`Type progression bias: ${getPlanningBiasInstruction(visualStyle)}`,
	]
		.filter(Boolean)
		.join(" ");
}
