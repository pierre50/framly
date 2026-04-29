import type {
	ProjectLanguage,
	VideoAudioMode,
} from "@framly/shared";
import type { CanonicalVisualStyle } from "../index";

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

- Do NOT write narration as a colon-separated enumeration ("A : B, C, D") — that reads as a list ticker, not narration
  BAD: "La réunion commence : le patron entre, tous se lèvent, le silence s'installe"
  GOOD: "La réunion commence. Le patron entre. Tous se lèvent."
  If multiple things happen simultaneously, connect them with conjunctions or write them as a single flowing sentence.

- NEVER use Roman numerals (I, II, III, IV, V, VI…) in the narration
  → Always use Arabic numerals: 1, 2, 3, 4, 5…
  → This applies to dates, rankings, centuries, and any other numeric reference
  BAD: "au IIe siècle", "Henri IV", "chapitre III"
  GOOD: "au 2e siècle", "Henri 4", "chapitre 3"


BAD:
"L'entreprise périclite"

GOOD:
"La trésorerie est épuisée en 8 mois. Le fondateur rachète ses parts. Quarante employés sont licenciés le même jour."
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

export function buildScene1HookRule(visualStyle: CanonicalVisualStyle): string {
	return `SCENE 1 — FIRST NARRATION RULE:
- Open on the clearest surprising fact, conflict, or visual contradiction from the brief.
- Use the briefAnalysis production profile for style-specific hook grammar.`;
}

export function buildTitleRules(visualStyle: CanonicalVisualStyle): string {
	return `TITLE RULES (for "videoTitle"):
- Max 6 words. Can be as short as 1–3 words if more powerful.
- The best title makes the viewer instantly understand the subject OR lean in with tension — never both at once.
- Follow the actual brief and production profile; do not title from generic ${visualStyle} tropes.`;
}

export function buildContinuityRule(_visualStyle: CanonicalVisualStyle): string {
	return `${SCENE_CONTINUITY_RULES}

FORMAT-SPECIFIC CONTINUITY:
- Use briefAnalysis.productionProfile and the project bible for any format-specific continuity constraints.
- Do not rely on backend visualStyle templates for structure; if the video needs one location, one object, one speaker, one memory, one document, or one transformation thread, that rule must be visible in the generated brief/storyboard/bible context.`;
}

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

Structure: ACTION → CONSÉQUENCE IMMÉDIATE (escalation, 3s–5s)
BAD: "Il tente quelque chose." ← title card, zero information
BAD: "Nouvelle tentative." ← label, not narration
GOOD (3s): "Il fonce. Résultat : le sol."
GOOD (5s): "Le plan était élaboré. Trois étapes, une seule chance. Ça a duré une seconde."
→ Name the intention or effort, then the immediate result. Two beats minimum even in a 3s scene.

Structure: ABSURDE DEADPAN (comédie, escalation)
BAD: "Il essaie encore." ← no information, no contrast
GOOD: "Tentative suivante. Matériel improvisé, confiance absolue, deux heures de préparation. L'adversaire le regarde. Rien ne se passe."
→ Sell the effort and the preparation, then the instant failure. The comedy is in the gap between what was invested and what happened.

Structure: OPEN LOOP (build/escalation — NEVER close the beat before the next scene opens it)
BAD: "Il a esquivé." ← closes the loop, viewer can mentally move on
BAD: "La situation est tendue." ← atmospheric label, adds nothing
GOOD: "Il recule. Pas assez." ← the threat is still arriving, next scene is already implied
GOOD: "Il s'arrête. Quelque chose vient de changer." ← tension held open without explaining what
→ Never summarize what just happened. End mid-action, mid-consequence, or on the moment just before the result lands. The viewer must feel the next scene is already in motion.
`;

export const INTENT_NARRATION_EXAMPLES = `NARRATION BY SCENE INTENT — these scene types are consistently under-written; treat the examples as a minimum floor:

intent=hook (opening scene — must scroll-stop, set up the full premise):
- BAD: "Le début." ← meaningless
- BAD: "Deux personnages face à face." ← caption, tells nothing
- GOOD: "D'un côté, dix. De l'autre, un seul. La situation est absurde. Personne ne bouge encore."
→ Name the contrast and the premise explicitly in the first sentence. WHO + WHAT + why it's worth watching. Do not describe, set up.

intent=build (early middle — world established, tension brewing, nothing resolved yet):
- BAD: "La situation se développe." ← vague, no information
- BAD: "Ils se regardent." ← caption
- GOOD: "Trois tentatives. Aucun résultat. Le champion n'a pas bougé d'un mètre. La stratégie va devoir changer."
→ Name what has ACCUMULATED so far (attempts, time, failed efforts), then point toward what hasn't happened yet. End on the implication, not the conclusion.

intent=escalation or intent=build (3s–5s action beat):
- BAD: "Il tente quelque chose." ← zero information
- BAD: "Nouvelle tentative." ← label, not narration
- GOOD (3s): "Il fonce. Résultat : le sol."
- GOOD (5s): "Plan élaboré. Matériel improvisé. Trois heures de préparation. L'adversaire le regarde deux secondes."
→ Name the plan or effort, then the instant result. Two beats minimum. The gap between preparation and outcome IS the narration.

intent=escalation (7s — needs 8+ words, fill the beat):
- BAD: "Il tente une attaque." ← 5 words, too thin
- GOOD: "Nouvelle stratégie. Plus primitive, plus directe. Il s'approche lentement, confiant. L'adversaire baisse les yeux. Puis les relève. Son expression ne change pas. Rien ne se passe."
→ Slow it down. Name every micro-beat: the setup, the attempt, the contact, the reaction, the silence after.

intent=payoff (final scene — wide emotional shot, resolution):
- BAD: "Le personnage regarde le paysage." ← title card, does not fill screen time
- BAD: "La fin." ← meaningless placeholder
- GOOD: "Sur la place déserte, il reste seul. Ce qui était là n'existe plus. Le vent porte quelque chose d'absent. Il ne se retourne pas."
→ Name what remains, what is missing, what has shifted — do not summarise, narrate the emotional weight through concrete detail.

intent=setup or intent=development with no named characters (atmospheric exterior):
- BAD: "Dans les rues de la ville." ← title card, not narration
- GOOD: "La rue s'anime lentement. Un marché s'ouvre, des vendeurs disposent leurs étals, des enfants courent entre les passants. La ville respire, ordinaire et lumineuse."
→ Describe motion, sound, light, texture — what the viewer registers in real time, not a label.

intent=reveal (aftermath, discovery):
- BAD: "Le personnage avance dans l'espace vide." ← caption
- GOOD: "Il avance lentement dans le couloir silencieux. Les portes sont ouvertes. Les chaises, renversées. Il appelle. Sa voix ne revient pas."
→ Narrate what has changed, what the character does, what the viewer must register as irreversible.`;

export function buildCtaNarrationRule(
	_visualStyle: CanonicalVisualStyle,
	options?: { isVlog?: boolean },
): string {
	const delivery = options?.isVlog
		? "For vlog, the creator should deliver this face-camera as a natural reaction to what just happened, not as a marketing CTA."
		: "It should feel like the final thought of the video, not a platform CTA.";
	return `FINAL ENGAGEMENT RULE — For any scene where storyPhase=cta:
- The narration must combine the visual payoff with a specific comment trigger: a choice, dilemma, contradiction, open question, or "what would you do?" moment.
- The comment trigger must come from the briefAnalysis production rules, storyboard reveal, or the actual final beat — not from a backend style template.
- ${delivery}
- Forbidden: "Abonne-toi", "Like si", "Partage si", "Commente si" — no explicit platform mechanics
- NO preamble, NO setup, NO recap — drop straight into the question or statement
  → ≤5s scene: one line only, no filler whatsoever
  → 7s–10s scene: you may open with ONE specific callback line that names a detail from the video, then the question — 2 sentences absolute max. Never pad to fill the duration.
- Tone must match the productionProfile narration grammar and the rest of the video.
- BAD: "N'oublie pas de t'abonner pour plus de contenu !" ← platform ask, kills the vibe
- BAD: "C'était incroyable, non ?" ← generic, no specificity
- BAD: "La menace arrive." ← payoff only, no social trigger
- BAD (7s): "Ce qui vient de se passer est assez incroyable. Beaucoup de choses ont eu lieu. Et toi qu'est-ce que tu en penses ?" ← 3 filler sentences before a generic question
- GOOD (vlog 5s): "Ok, là je cours ou je continue de filmer ?"
- GOOD (historical 10s): "7 000 défenseurs contre 80 000. T'aurais tenu jusqu'au bout ou t'aurais fui ?"`;
}
