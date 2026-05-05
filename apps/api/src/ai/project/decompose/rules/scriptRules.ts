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

const HOOK_NARRATION_BY_STYLE: Partial<Record<CanonicalVisualStyle, string>> = {
	what_if:
		"Name the impossible thing immediately — the specific invention, consequence, or anomaly that exists only in this alternate timeline. Do not open with the historical baseline.",
	historical:
		"Open on the single most counterintuitive fact — the one the viewer did not expect. Name it explicitly in the first sentence.",
	science:
		"Open on the paradox or counterintuitive finding. Challenge a common belief in the first sentence — do not build toward it.",
	documentary:
		"Open on the most uncomfortable or surprising fact that is happening right now. Skip the topic framing.",
	absurd:
		"Establish both poles of the absurd premise in the first sentence. The contrast IS the hook.",
	mashup:
		"Name both colliding worlds in the first sentence. The viewer needs both poles immediately.",
	pov:
		"Open already inside the situation — describe what the viewer sees and feels at T=0, not how they arrived.",
	analog_horror:
		"Open on a specific piece of evidence that something is wrong. Name the artifact, the date, the anomaly.",
	archive_vhs:
		"Open as if this is a recovered document — name what it is, where it was found, and what it shows.",
	liminal:
		"Name the specific wrongness immediately — a spatial detail that should not be there, or one that is missing.",
	weirdcore:
		"Name the logic violation immediately. Do not describe the feeling — describe the impossible thing.",
	tutorial:
		"Open on the finished result — the most impressive visual of the completed dish, object, or skill. Start by naming the finished thing itself in the first words, ideally as a punchy noun phrase or micro-sentence. For recipes, begin with the dish name itself (example: 'Carbonara.'). Then name the specific texture or detail that makes it irresistible. Do not start with the ingredients list.",
	before_after:
		"Open on the worst specific defect of the before state. Name it — do not describe vague deterioration.",
	restoration:
		"Open on the most damaged or historically significant detail. The specific decay IS the hook.",
	editorial:
		"Open on the most arresting visual detail — one sentence, no setup, no context.",
};

export function buildScene1HookRule(visualStyle: CanonicalVisualStyle): string {
	const styleGuidance = HOOK_NARRATION_BY_STYLE[visualStyle];
	return `SCENE 1 — FIRST NARRATION RULE:
- Open on the clearest surprising fact, conflict, or visual contradiction from the brief.
${styleGuidance ? `- Format-specific: ${styleGuidance}` : "- Use the briefAnalysis production profile for style-specific hook grammar."}`;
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

export function buildStyleSpecificNarrationRules(
	visualStyle: CanonicalVisualStyle,
): string {
	switch (visualStyle) {
		case "what_if":
			return `WHAT-IF NARRATION RULES:
- EVIDENCE STACKING (middle scenes): each scene between the hook and the final payoff must name exactly ONE specific invention, practice, or consequence that exists only in this alternate timeline. Class labels are forbidden — name the thing.
  BAD: "La technologie était bien plus avancée." — class label, no specifics
  BAD: "Des machines alimentaient toute la ville." — still a class label
  GOOD: "Un moteur à eau pressurisée de la taille d'une maison alimentait vingt aqueducs simultanément — Rome avait l'eau courante filtrée dès l'an 200."
- PRESENT REALITY CONTRAST (final scene): the last scene narration must be grounded in TODAY's actual world — not continue inside the alternate timeline. Explicitly name one concrete fact that is still missing, broken, or unfulfilled right now because this timeline never happened.
  BAD: "Le monde alternatif continue de prospérer." — still inside the alternate world, no contrast
  BAD: "Cette civilisation aurait changé le monde." — vague, no named present-day fact
  GOOD: "En 2024, 2 milliards de personnes n'ont toujours pas accès à l'eau potable. Dans cette timeline, c'était résolu en l'an 200."
  GOOD: "La bibliothèque d'Alexandrie aurait sauvé 1 400 ans de science. À la place : le Moyen Âge."`;

		case "historical":
			return `HISTORICAL NARRATION RULES:
- NAMED ANCHORS (all scenes): every narration sentence must contain at least one named anchor — a person, place, date, institution, named mechanism, or named document. "Les troupes avancèrent" is not a sentence; "Les Janissaires franchissent les murailles de Constantinople le 29 mai 1453" is.
  BAD: "La situation changea radicalement." — zero anchor
  GOOD: "En 48 heures, César traverse le Rubicon avec la 13e légion. Le Sénat vote l'état d'urgence."
- PRESENT-DAY BRIDGE (final scene): the last scene narration must name something that is STILL VISIBLE, STILL ACTIVE, or STILL MISSING today as a direct consequence of what just happened. The bridge from past to present is what makes the video shareable.
  BAD: "Cet événement a changé le cours de l'histoire." — no named bridge, zero stakes for the viewer
  BAD: "Le monde ne sera plus jamais le même." — vague, could end any historical video
  GOOD: "Le traité signé ce jour-là régit encore aujourd'hui les frontières de trois pays européens."
  GOOD: "Cette décision coûte encore 400 milliards par an aux systèmes de santé occidentaux."`;

		case "science":
			return `SCIENCE NARRATION RULES:
- MECHANISM STACKING (middle scenes): each middle scene narration must name exactly ONE specific physical, biological, chemical, or mathematical mechanism. Restating the same concept with a different number or phrasing is forbidden.
  BAD: "Le corps réagit de manière surprenante." — no mechanism
  BAD: "Ce phénomène est encore plus fort que prévu." — restatement, not a new mechanism
  GOOD: "La myéline isole les axones — sans elle, le signal électrique se disperse avant d'atteindre le muscle. C'est pour ça que la sclérose en plaques ralentit d'abord les mains."
- PRACTICAL CONSEQUENCE (final scene): the last scene narration must answer "qu'est-ce que ça change dans ma vie ?" with a concrete, named consequence for the viewer. Abstract science conclusions are forbidden.
  BAD: "La science continue de nous surprendre." — no consequence
  BAD: "Ce mécanisme est fascinant." — no practical bridge
  GOOD: "C'est pour ça que la dose sur ta boîte d'ibuprofène est fausse pour 70 % des adultes — elle a été calibrée sur des hommes de 70 kg en 1962."
  GOOD: "Conséquence directe : dormir moins de 6 heures multiplie ton risque d'Alzheimer par 1,89. Pas un facteur de risque. Un mécanisme documenté."`;

		case "documentary":
			return `DOCUMENTARY NARRATION RULES:
- NAMED EVIDENCE (middle scenes): each middle scene narration must add one piece of named, observable evidence — a statistic with a source, a named person, a place, a document, or a direct quote. "La situation est préoccupante" is never evidence.
  BAD: "Des milliers de personnes sont touchées chaque année." — unverifiable, no anchor
  BAD: "Le problème est plus profond qu'on ne le croit." — atmospheric, zero information
  GOOD: "En 2022, l'OMS documente 4,2 millions de décès liés à la pollution de l'air intérieur — plus que le tabac."
  GOOD: "Marco T., ancien directeur de la division, confirme dans ses mémoires : les tests étaient falsifiés dès 2009."
- SYSTEMIC CAUSE (final scene): the last scene narration must name the underlying structural reason why the problem exists — not restate the symptom. The viewer already saw the symptom in scene 1; the payoff is the mechanism that keeps it alive.
  BAD: "Le problème persiste malgré les alertes." — restates scene 1
  BAD: "Il reste encore beaucoup à faire." — generic, no information
  GOOD: "La réglementation qui devrait l'arrêter a été rédigée par le lobby qu'elle était censée encadrer — article 12, alinéa 3, inséré en commission en 2017."`;

		case "absurd":
		case "mashup":
			return `${visualStyle.toUpperCase()} NARRATION RULES:
- PUNCHLINE DELIVERY (final scene): the last narration line IS the joke — do not add any sentence after the punchline. Never explain why it is funny. Never add a reaction caption ("c'est dingue", "incroyable", "voilà voilà"). The punchline lands and the video stops.
  BAD: "Et c'est comme ça qu'un chevalier médiéval a gagné le meilleur employé du trimestre. La vie est bizarre." ← the second sentence kills it
  BAD: "Résultat : zéro. On vous l'avait bien dit." ← meta-comment after the punchline
  GOOD: "Et c'est comme ça qu'un chevalier médiéval a gagné le meilleur employé du trimestre." ← full stop, nothing after
- NO ESCALATION DESCRIPTION: never write narration that describes how absurd or chaotic the situation is becoming. Show the specific impossible thing — the narration names the concrete impossible detail, not the vibe.
  BAD: "La situation devient de plus en plus folle." — describes the vibe, not a concrete beat
  GOOD: "Le chevalier remplit son formulaire RH à la plume d'oie. La RH lui envoie un PDF." ← two concrete specific things`;

		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return `TRANSFORMATION NARRATION RULES:
- SPECIFIC DEFECTS (hook scene): the opening narration must name the exact defect, damage, or starting state — not vague degradation. The viewer needs a named detail to recognise in the reveal.
  BAD: "L'espace est dans un état déplorable." — zero anchor for the callback
  GOOD: "Infiltration côté nord, traces noires sur deux mètres. Câblage apparent depuis 1987. La fenêtre du fond est murée au contreplaqué."
- REVEAL CALLBACK (final scene): the last scene narration must explicitly name and close the loop on the specific defects from the hook. Generic reveal narration is forbidden — the viewer needs to hear the exact thing that was broken, now fixed.
  BAD: "Le résultat final est saisissant." — no callback, could describe any transformation
  BAD: "L'espace est méconnaissable." — vague, zero connection to scene 1
  GOOD: "Le mur nord est sec. Le câblage est sous gaine. La fenêtre murée depuis 1987 laisse entrer la lumière." ← closes every defect named in scene 1
  ${visualStyle === "makeover" ? "- SUBJECT REACTION: include the subject's first spoken or visible reaction to the reveal — their expression or line closes the emotional loop, not just the visual result." : ""}${visualStyle === "restoration" ? "- HISTORICAL STAKES: the final narration must name what would have been permanently lost without the restoration — the object's historical identity is the emotional engine." : ""}`.trim();

		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
			return `ATMOSPHERIC NARRATION RULES (${visualStyle.toUpperCase()}):
- LEAVE UNANSWERED (final scene): the last narration must name one specific thing that has NO explanation — not an abstract feeling of dread, but a concrete named detail that should have a reason and does not. The viewer must leave with an unresolved specific, not a vibe summary.
  BAD: "Le silence reprend. L'ombre retombe. Quelque chose n'a pas de réponse." — atmospheric wrap-up, closes everything
  BAD: "On ne sait toujours pas ce qui s'est passé." — meta-comment, kills immersion
  GOOD: "La date sur le dernier enregistrement est trois semaines après la fermeture du bâtiment." ← specific, named, no explanation, stays open
  GOOD: "Le numéro de chambre dans le carnet ne correspond à aucune chambre de l'hôtel." ← same structure
- NO CLOSURE LANGUAGE: forbidden final narration words and phrases — "le silence reprend", "l'obscurité retombe", "on ne saura jamais", "le mystère reste entier", "tout redevient calme", "rien n'a changé". These are atmospheric wrappers that signal the video is over and defuse the tension.`;

		default:
			return "";
	}
}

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
