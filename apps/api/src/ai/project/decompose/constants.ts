import type {
	ProjectLanguage,
	VideoAudioMode,
	VideoTone,
} from "@framly/shared";
import type { CanonicalVisualStyle } from "./index";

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

export const LANGUAGE_INSTRUCTION: Record<ProjectLanguage, string> = {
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
