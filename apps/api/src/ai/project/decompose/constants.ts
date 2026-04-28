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
- Deadpan delivery usually works better than trying to sound amused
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

- Intense, grounded, emotional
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
- Keep the world logic serious and readable inside a believable real environment
`,
	mashup: `
PRESET: MASHUP

- Combine two worlds, eras, or logics in one instantly readable premise
- The opening must make the collision obvious immediately
- Keep the absurdity coherent enough to read fast on mobile
- Let the collision feel physically present in one believable lived-in world
`,
	absurd: `
PRESET: ABSURD

- Favor one bold ridiculous premise over many weak weird details
- The first scene must be immediately surprising and visually clear
- Keep the humor compact, visual, and easy to understand
- Treat the impossible like ordinary social reality
- Prefer hyperreal everyday capture over stylized cinematic beauty
`,
	body: `
PRESET: BODY / PHYSICAL FEELING

- Favor bodily signals, weakness, tension, pain, hunger, dizziness, or altered energy
- Make the viewer feel the physical state through concrete symptoms and imagery
- Keep the progression embodied, not abstract
- Keep the body logic realistic and physically legible
`,
	mental: `
PRESET: MENTAL / INNER STATE

- Favor perception shifts, isolation, stress, dread, or dissociation made visible
- Let the scenes move through emotional or mental escalation
- Keep the imagery readable and emotionally coherent
- Keep the environment believable enough that the wrongness feels experienced, not decorative
`,
	pov: `
PRESET: POV / IMMERSION

- Make the viewer feel dropped directly into the experience
- Favor immediate framing, direct sensory cues, and a strong present-tense beat
- Keep the progression subjective but clear
- Keep movement body-scale and physically credible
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
	street_interview: `
PRESET: STREET INTERVIEW

- Treat the video as a native-language street interview or candid testimony
- The "narration" field is NOT voice-over here: it must be the interviewee's own spoken words, as if transcribed from the source clip
- Keep the interviewee's words in the project source language; do not translate, dub, summarize, or switch languages
- Favor one recurring portrait/interview frame, subtitles, and raw human specificity over visual variety
- The event being described can happen at night, in the metro, or in a tense place; the interview recording itself must look like a calm daytime street interview, not a reenactment
- Frame the interviewee as a close daytime street interview: chest-up medium close-up, slight three-quarter angle, eye-level phone camera, interviewer-held microphone entering from the lower side or edge of frame
- The interviewee must not hold or grip the microphone; it belongs to the interviewer just outside frame
- Image prompts must feel like a raw vertical smartphone frame, not a cinematic portrait or thriller scene: ordinary daytime public background, imperfect daylight, realistic skin, casual stylish clothes, composed expression, no beauty filter, no glossy AI polish
- Video prompts must keep the interviewee planted in place, speaking to camera with subtle face/mouth movement only and a nearly locked handheld frame
- Never make the interviewee walk, turn away, move through the street, appear from behind, hold the microphone, look terrified, or perform cinematic camera moves
- Never use cinematic or reenactment language such as film still, dramatic lighting, golden-hour glow, cold night street, tense horror face, dolly, push-in, orbit, wide tableau, rear view, or walking away
- The value comes from the person's lesson, confession, memory, or lived advice
`,
	editorial: `
PRESET: EDITORIAL

- Favor strong styling, sculpted light, confident composition, premium attitude, and magazine-grade clarity
- Every frame should feel intentionally designed, not accidental
- Push elegance, pose, silhouette, and texture
`,
};

const TITLE_RULES_BY_STYLE: Record<CanonicalVisualStyle, string> = {
	historical: `- The event and subject must be identifiable — the viewer needs context to care.
- A date, name, or concrete "what happened" anchors the hook.
- ✓ "Hiroshima, 6 août 1945" ✓ "Le jour où Rome a brûlé" ✓ "8h15" ✓ "Trois jours avant la chute"
- ✗ Poetic image that hides the subject ✗ Vague emotional labels with no factual anchor`,

	science: `- Name the mechanism, phenomenon, or what the viewer will learn — directly.
- Numbers, body parts, and "what X does to Y" structures work best.
- ✓ "Pourquoi ton cœur lâche" ✓ "Le cerveau sous adrénaline" ✓ "0,003 secondes"
- ✗ "La science explique" ✗ Wonder-language that withholds the subject`,

	documentary: `- Name the subject, craft, or person — specific noun phrase, not a theme.
- ✓ "Le dernier couteau forgé à la main" ✓ "L'homme qui répare les montres"
- ✗ Abstract admiration ("Un artisan passionné") ✗ Thematic summary with no concrete anchor`,

	construction: `- Name the project, the stage, or the duration. Specificity beats aspiration.
- ✓ "3 mois pour tout refaire" ✓ "De la dalle au carrelage" ✓ "Avant les fondations"
- ✗ Generic upgrade language ✗ "Belle transformation"`,

	before_after: `- The contrast IS the hook — name what changed or hint the gap between states.
- ✓ "La cuisine avant/après" ✓ "6 semaines" ✓ "Ce que personne n'a vu entre les deux"
- ✗ Generic "transformation" language ✗ Describing the reveal instead of hinting it`,

	restoration: `- Name the object or material being restored. Specificity and age work as hooks.
- ✓ "La chaise de 1923" ✓ "45 minutes pour effacer 80 ans" ✓ "Avant qu'il disparaisse"
- ✗ Generic nostalgia ✗ Abstract beauty language`,

	makeover: `- Name what gets upgraded or hint the payoff gap. The result should feel imminent.
- ✓ "Ce bureau avant" ✓ "3 jours pour tout refaire" ✓ "La pièce que personne ne regardait"
- ✗ "Glow up" without a specific subject ✗ Generic aspirational labels`,

	what_if: `- State the premise directly. "Et si", alternate framing, or named consequence.
- ✓ "Et si Rome n'avait jamais chuté" ✓ "Sans la Révolution" ✓ "Napoléon survit"
- ✗ "Un autre monde" ✗ Philosophical framing that hides the actual premise`,

	mashup: `- Name the collision — both elements must be instantly readable.
- ✓ "Napoléon à TikTok" ✓ "Versailles en 2084" ✓ "Le chevalier au bureau"
- ✗ "Deux mondes" ✗ One-sided reference that hides the other element`,

	absurd: `- State the ridiculous premise directly. More specific = funnier.
- ✓ "J'ai commandé un avocat à la NASA" ✓ "Mon chat gère mes finances"
- ✗ "C'est absurde" ✗ Describing the joke from the outside instead of stating it`,

	body: `- Name the physical state or symptom viscerally. Numbers and durations anchor it.
- ✓ "Quand le corps lâche" ✓ "48h sans dormir" ✓ "Ce que la douleur fait au cerveau"
- ✗ Generic wellness language ✗ Abstract "ton corps" without a concrete symptom`,

	mental: `- Name the psychological state directly. First-person or clinical both work.
- ✓ "3h du matin, encore" ✓ "Le cerveau en burn-out" ✓ "Ce que l'anxiété ressemble"
- ✗ Abstract introspection ✗ Generic "émotions" without any concrete anchor`,

	pov: `- Put the viewer inside the moment. Direct address or first-person framing.
- ✓ "Tu tombes" ✓ "Première fois en chute libre" ✓ "Ce que tu vois à l'impact"
- ✗ Third-person description of the experience ✗ Distant observation`,

	dreamcore: `- Short, quiet, slightly wrong. The atmosphere IS the title — don't explain it.
- ✓ "Le couloir" ✓ "Tu connais cet endroit" ✓ "Porte 7"
- ✗ Describing the vibe ✗ Mentioning "dreamcore" or "nostalgie" explicitly`,

	liminal: `- Name the space or suspended moment. Short, flat, slightly uneasy.
- ✓ "Niveau -3" ✓ "La salle d'attente" ✓ "Couloir C"
- ✗ Poetic or dramatic titles ✗ Over-explaining the unease`,

	weirdcore: `- Name the broken rule or wrong object. Slightly off, symbolic, childlike.
- ✓ "Le panneau dit non" ✓ "Tu n'es pas censé être là" ✓ "Porte 7"
- ✗ Explaining the weirdness ✗ Abstract surrealism labels`,

	analog_horror: `- Use found-footage conventions: tape numbers, dates, institutional references.
- ✓ "Bande #7 — 1987" ✓ "Enregistrement retrouvé" ✓ "Cassette 4"
- ✗ Cinematic titles that break the found-footage frame ✗ Describing the dread`,

	archive_vhs: `- Name it like a real document: date, place, broadcast code.
- ✓ "Été 1994 — bande VHS" ✓ "Archive #12" ✓ "Retransmission 1989"
- ✗ Poetic framing ✗ Titles that don't feel like recovered documents`,

	ps2: `- Name it like a game screen: level, zone, loading state. Short and flat.
- ✓ "Zone 3" ✓ "Chargement..." ✓ "Niveau oublié"
- ✗ Descriptive titles that break the game-world feeling ✗ Meta-commentary`,

	disposable_film: `- Name the memory, the night, or the person. Intimate, specific, dateable.
- ✓ "La soirée d'avant" ✓ "Août 2019" ✓ "Le dernier été"
- ✗ Stylized or poetic titles ✗ Abstractions that lose the candid memory feel`,

	street_interview: `- Name the person, lesson, or raw confession directly.
- ✓ "Le conseil de Samir" ✓ "Elle a tout perdu" ✓ "À 52 ans"
- ✗ Polished documentary titles ✗ Generic motivation labels`,

	editorial: `- Single noun or minimal phrase. Premium, intentional, no storytelling.
- ✓ "Automne" ✓ "Soie" ✓ "La collection" ✓ "Blanc"
- ✗ Descriptive sentences ✗ Storytelling titles ✗ Adjectives without a noun anchor`,

	none: `- Write what concretely happens, changes, or is lost — from inside the story.
- Numbers, names, and direct actions work best.
- ✓ "3 secondes" ✓ "Elle n'a pas attendu" ✓ "Le dernier virage"
- ✗ Summaries from the outside ✗ Emotional labels that could fit any story`,
};

const SCENE_1_HOOK_BY_STYLE: Record<CanonicalVisualStyle, string> = {
	historical:
		"The first sentence must name the event, subject, or date AND extend into what is happening or who is affected — a label alone is a title card, not a hook. BAD: 'Le 6 août 1945, à Hiroshima.' — this is a title card. GOOD: 'Le 6 août 1945, à Hiroshima, une famille prend son petit déjeuner. Dans moins de deux heures, il ne restera rien.' The date anchors the viewer; the action gives them a reason to stay.",
	science:
		"The first sentence must state the question, mechanism, or fact the video will explain — don't open with context, open with the phenomenon.",
	documentary:
		"The first sentence must introduce the specific subject, person, or craft directly — not a general theme but the exact thing being documented.",
	construction:
		"The first sentence must establish the starting state of the project — what exists now and what is about to change.",
	before_after:
		"The first sentence must show the current state clearly so the contrast will land — the viewer needs to see what will be transformed.",
	restoration:
		"The first sentence must name the object or material and its current condition — specificity makes the restoration satisfying.",
	makeover:
		"The first sentence must establish the before state or the gap — the payoff is only powerful if the starting point is clear.",
	what_if:
		"The first sentence must state the alternate premise directly — do not delay or build up to it. The concept is the hook.",
	mashup:
		"The first sentence must make the collision between the two worlds immediately readable — name both elements or make the contrast obvious.",
	absurd:
		"The first sentence must drop the viewer directly into the absurd premise — specific, active, and already happening. Do not build up slowly and do not open like a title card.",
	body:
		"The first sentence must name the physical state or symptom directly — put the viewer in the body immediately, not after context.",
	mental:
		"The first sentence must establish the psychological state directly — name the feeling, behavior, or situation without preamble.",
	pov:
		"The first sentence must drop the viewer into the experience immediately — direct address or present-tense action, no setup.",
	dreamcore:
		"The first sentence must establish the specific space or sensation with one concrete detail — not a theme, a detail.",
	liminal:
		"The first sentence must place the viewer in the transitional space with one observable physical detail — corridor, light, sound, surface.",
	weirdcore:
		"The first sentence must present the broken rule or wrong element immediately — the wrongness IS the hook.",
	analog_horror:
		"The first sentence must feel like a document or recording — establish the source, date, or anomaly that frames everything after.",
	archive_vhs:
		"The first sentence must read like archival material — establish the context, date, or subject as if from a real recovered document.",
	ps2:
		"The first sentence must establish the game-world context — level, zone, or world state — so the viewer is inside the space immediately.",
	disposable_film:
		"The first sentence must place the viewer in the specific memory — name the time, person, or occasion that makes this moment real.",
	street_interview:
		"The first sentence must be the interviewee speaking directly in first person or direct address — not a narrator summarizing them. BAD: 'Il raconte qu'il a perdu du temps.' GOOD: 'J'ai perdu vingt ans à croire que l'argent allait me sauver.'",
	editorial:
		"The first sentence can be minimal but must establish the subject, product, or collection — the viewer must know what they are looking at.",
	none:
		"The first sentence must deliver the clearest surprising fact, tension, or visual contradiction — no setup, no preamble.",
};

export function buildScene1HookRule(visualStyle: CanonicalVisualStyle): string {
	const rule = SCENE_1_HOOK_BY_STYLE[visualStyle] ?? SCENE_1_HOOK_BY_STYLE.none;
	return `SCENE 1 — FIRST NARRATION RULE:\n- ${rule}`;
}

export function buildTitleRules(visualStyle: CanonicalVisualStyle): string {
	const styleRule = TITLE_RULES_BY_STYLE[visualStyle] ?? TITLE_RULES_BY_STYLE.none;
	return `TITLE RULES (for "videoTitle"):
- Max 6 words. Can be as short as 1–3 words if more powerful.
- The best title makes the viewer instantly understand the subject OR lean in with tension — never both at once.
${styleRule}`;
}

const NARRATION_STYLE_RULES: Record<CanonicalVisualStyle, string> = {
	historical: `HISTORICAL NARRATION RULES:
- Every scene must name at least one specific actor, institution, place, date, or mechanism
- Avoid abstract decline language ("l'empire s'affaiblit", "la situation se dégrade") — use who did what, when, and what broke
- Build FACT → MECHANISM → CONSEQUENCE in every scene
- Named actors, dates, and institutions anchor viewer attention`,

	science: `SCIENCE NARRATION RULES:
- Every scene must unlock a visible mechanism, symptom, reaction, or consequence
- Avoid "the body reacts" or "science explains" — use concrete verbs, material changes, body-state shifts
- Make each scene answer one specific "why" or "what happens when"
- Wonder language earns its place only after the mechanism is shown`,

	documentary: `DOCUMENTARY NARRATION RULES:
- Start from a visible real-world oddity, gesture, tool, material, place, or proof
- Do not romanticize early — earn admiration through concrete process beats
- Avoid passion, beauty, craftsmanship, calm, or meaning language until earned by a specific action
- Prefer tactile verbs and visible actions over admiration`,

	construction: `CONSTRUCTION NARRATION RULES:
- Each scene must name the specific stage, material, or tool being shown
- No vague "the project advances" — name what exists now and what the next step will produce
- Move through recognizable stages: site preparation, structure, finishing, reveal
- Specificity earns the final payoff`,

	before_after: `BEFORE/AFTER NARRATION RULES:
- Show intermediate process beats — don't jump from start to reveal
- Each scene must mark a visible, named state change that earns the contrast
- The before state must be as specific as the after state
- Avoid vague transformation language — name what exactly changed`,

	restoration: `RESTORATION NARRATION RULES:
- Name the specific damage and the specific intervention technique
- Use tactile verbs: sand, strip, press, re-glue, coat, polish, seal
- Avoid aesthetic commentary before the result is shown
- Build damage → method → recovered state in concrete material terms`,

	makeover: `MAKEOVER NARRATION RULES:
- Each scene must mark a specific visible upgrade — name what changed
- Show the gap between before and after through concrete details, not aspirational language
- Land the final payoff on an unambiguous visual result
- "Amazing transformation" is not narration — the specific change is`,

	what_if: `WHAT IF NARRATION RULES:
- Commit to the alternate premise — no hedging ("perhaps", "one could imagine")
- Every scene must show a concrete consequence of the changed premise
- Don't describe the concept — show what would happen as a result
- Escalate consequences from scene to scene, don't restart the premise
- Treat the premise like ordinary reality inside the story, not like a thought experiment being announced from outside
- Follow the speculative narrative sequence when present: set up the world rule, then an unexpected normal action, then the explanation/escalation, then the twist, then the lingering aftertaste
- The final aftertaste (storyPhase=cta) must be a short curiosity-gap question — "Et si à la place c'était X ?" or "T'aurais fait quoi dans ce monde ?" not a generic closing line`,

	mashup: `MASHUP NARRATION RULES:
- Both worlds must stay readable in every scene — don't let one dominate and drop the other
- Each scene must pay off the collision with a concrete beat, not just describe the juxtaposition
- Escalate the absurdity of the combination, not the world-building
- Keep the collision coherent enough to read on mobile in one pass
- The clash should feel lived, social, and physically present — not like a poster tagline
- Follow the speculative narrative sequence when present: set up the collision, then an unexpected normal action, then explanation/escalation, then the twist, then the lingering aftertaste
- The final aftertaste (storyPhase=cta) must be a short opinion question — "T'aurais voulu voir quel autre clash ?" not a generic closing line`,

	absurd: `ABSURD NARRATION RULES:
- Stay committed to the one ridiculous premise — don't multiply absurd elements
- Each scene must escalate or reveal a new consequence of the original premise
- Humor comes from specificity, social logic, and commitment, not random chaos
- Treat the impossible as normal behavior inside the world
- Do not open with dates, places, chapters, or documentary-style labels
- Prefer deadpan lines that add irony, consequence, or hidden social logic over lines that only describe the frame
- Build: premise → unexpected normal action → escalation → punchline/twist → aftertaste
- BUILD SCENES: anchor with at least one concrete number or measurement that makes the absurdity specific. "L'escargot couvre sept centimètres par heure en conditions optimales" not "l'escargot avance lentement". A number makes the gap between the situation and normal reality feel real, and real = funny.
- ESCALATION SCENES — MANDATORY STRUCTURE: PLAN or EFFORT (name it specifically: what was prepared, how committed it was) → ATTEMPT (what they actually tried, one action beat) → DEADPAN RESULT (the flat failure or non-event stated immediately). The gap between preparation and outcome IS the joke. EXCEPTION to the open-loop rule: for absurd escalation, CLOSE THE LOOP — state the result flat. BAD: "Il fonce. L'adversaire attend." ← open loop, no punchline. GOOD: "Il fonce. Résultat : le sol." ← loop closed, joke lands.
- CTA SCENE — you may open with ONE LINE stating the payoff reveal (name the twist, score, or final fact), then end with the engagement question. Structure: [one specific callback detail] + [short ironic question]. Never drop the question. GOOD: "Dix essais. Zéro victoire. Et toi t'aurais vu qui gagner ?" The final aftertaste (storyPhase=cta) must be a short ironic question that makes the viewer want to comment — not "Abonne-toi" and not a generic closing line`,

	body: `BODY NARRATION RULES:
- Write in second person ("tu ressens") or present-tense first person
- Name specific physical sensations, not categories — "les jambes cèdent, les paumes transpirent" not "le corps s'affaiblit"
- Each scene must identify one concrete bodily signal or state change
- Prefer body evidence over commentary: breath, pulse, tremor, heat, pressure, weakness, balance, grip, nausea
- Never describe the body from outside — stay inside the physical experience`,

	mental: `MENTAL NARRATION RULES:
- Name the psychological state through behavior or perception, not abstract labels
- "Tu relis le message trois fois" not "tu te sens anxieux"
- Each scene must show one observable manifestation of the inner state
- Let the inner state emerge through routine disruption, fixation, hesitation, repetition, or sensory mismatch
- Build escalation through behavior and perception shifts, not emotional summaries`,

	pov: `POV NARRATION RULES:
- Direct address or present-tense immersion — no external observer description
- Every scene must be from inside the experience: one physical sensation + one internal response or consequence
- Name what is being felt in the body (cold, pressure, resistance, breath, heartbeat) — not what "someone" would see from outside
- Do NOT describe what the camera already shows ("je descends", "je me retourne") — add what the image cannot show: the thought, the fear, the sensation, the hesitation
- Keep tight to the short character limit — one sharp sentence beats a padded paragraph

GOOD POV examples (serious/cinematic, calibrated to 3s–5s durations):
  3s (≈7 words): "Le froid traverse le gant. Rien autour." ← sensation + isolation
  3s: "Je bascule. L'océan s'ouvre sous moi." ← action + spatial vertigo
  3s: "Noir complet. Sauf la lampe. Et moi." ← sensory inventory
  5s: "Le passage se resserre. Les parois raclent la combinaison. Je pense à faire demi-tour." ← sensation + internal response (but trim to 65 chars)
  5s: "La profondeur avale la lumière. Quelque chose attend là-dedans." ← environment + implied dread
  5s: "Trop étroit. Mes épaules raclent pierre froide. Je force quand même." ← constraint + will

BAD: "Je descends lentement." ← describes the camera, not the experience
BAD: "Ma main s'approche d'une statue." ← caption, the image shows this already
BAD: "Je me débats." ← no sensation, no stakes, no interior`,

	dreamcore: `DREAMCORE NARRATION RULES:
- Concrete specific detail over vague atmosphere — name the exact object, surface, or sound
- "Le lino rayé de la salle d'attente" not "une atmosphère étrange"
- Do not explain the feeling — let the detail carry the emotional weight
- Make the line feel remembered, not invented from outside
- Short, still, specific — atmosphere through precision, not description`,

	liminal: `LIMINAL NARRATION RULES:
- Name the exact transitional space and one observable physical detail per scene
- Do not explain the unease — present the detail and let the viewer feel it
- Keep narration minimal and observational — never interpretive or atmospheric
- Favor ordinary details that should be harmless: fluorescent hum, wet tile, empty chairs, signage, carpet, echo
- Silence belongs in the space, not the sentence`,

	weirdcore: `WEIRDCORE NARRATION RULES:
- Each scene must state the specific broken rule or wrong element directly
- Do not explain why it is wrong — state the anomaly and stop
- "Le panneau dit SORTIE mais il n'y a pas de porte" not "quelque chose ne va pas"
- Keep the wrongness literal, childish, and sharply readable
- Present wrongness as fact, not as observation`,

	analog_horror: `ANALOG HORROR NARRATION RULES:
- Write narration as a document, log entry, or archival observation — anomaly-first
- State the specific observation before any context: "Cassette 4. Le sujet ne bouge plus. Les lumières s'éteignent à 3h17."
- Date, source, and specific anomaly — never atmospheric introduction
- The voice should feel like evidence handling, not spooky prose
- The dread comes from accumulating evidence, not descriptive language`,

	archive_vhs: `ARCHIVE/VHS NARRATION RULES:
- Write narration like recovered material — date, source, subject — factual register
- Archival description: what is documented, when, where — not storytelling prose
- Signal loss and imperfections belong in the image prompt, not interpreted in narration
- The footage should sound like a pre-existing document, not like a retro effect
- Keep the register documentary, not cinematic`,

	ps2: `PS2 NARRATION RULES:
- Write narration as game prompts, status messages, or loading text — flat, system-like
- One-liners work better than prose — let the image carry the atmospheric weight
- "Zone 3. Chargement interrompu." not "tu te trouves dans un espace étrange"
- Let level logic, warnings, menu language, and objective drift carry the mood
- Minimal, functional, slightly wrong — never literary`,

	disposable_film: `DISPOSABLE FILM NARRATION RULES:
- Write from inside the memory — specific names, dates, what was said or done
- Present-tense memory beat, not reflective summary from distance
- "Le flash grille les yeux. Quelqu'un rit derrière la caméra." not "c'était une belle soirée"
- Avoid nostalgia from above — stay in the room, in the body, in the accident of the moment
- Name the specific person, moment, or detail that makes this memory real`,

	street_interview: `STREET INTERVIEW NARRATION RULES:
- The "narration" field is the person's spoken line for subtitles, not an external narrator
- Write every narration in first person ("je", "j'ai", "moi") or direct address ("tu", "vous") when natural
- Do not write "il raconte", "elle explique", "la personne dit", "l'homme confie", or any third-person summary
- Do not translate the speaker; preserve the project source language and make the speech sound native in that language
- Every scene should feel like a short excerpt from the same person: concrete life detail, lesson, reversal, or punchline
- Favor natural phrasing, short sentences, and subtitle-friendly rhythm with light spoken pacing: use the ellipsis character (…) for meaningful pauses, keep breath groups short, and let occasional conversational fillers feel native when useful
- Do not overdo hesitation markers, sighs, or filler words; one or two human rhythm cues per scene is enough
- Avoid long comma chains that force rushed delivery or make the generated voice swallow words
- Avoid generic motivational slogans; the line must sound like a real person said it`,

	editorial: `EDITORIAL NARRATION RULES:
- Narration must be minimal — one line max per scene, or absent
- Subject or collection name only — no storytelling, no narrative arc
- "Soie. Automne. La collection." — the image IS the message
- If in doubt, write less. Silence serves editorial better than explanation`,

	none: `NARRATION RULES:
- Follow global narration rules directly — no style-specific constraints
- Ground every scene in concrete visual detail
- Name the specific subject, action, or consequence`,
};

export function buildNarrationStyleRules(visualStyle: CanonicalVisualStyle): string {
	return NARRATION_STYLE_RULES[visualStyle] ?? NARRATION_STYLE_RULES.none;
}

const CONTINUITY_EXTENSION: Partial<Record<CanonicalVisualStyle, string>> = {
	historical: `- Maintain a single chronological thread — each scene advances the timeline or deepens the same mechanism
- No scene should be a parallel example or digression — everything traces back to the same event thread
- Named actors and places should carry forward unless a handoff is explicit`,

	science: `- Each scene must build on the previous mechanism — progressive unlocking, not parallel examples
- Do not revisit an already-explained step — advance the mechanism or show its consequence`,

	documentary: `- Keep the same subject, craft, or person visible across all scenes — this is one document, not an anthology
- Progression must trace through observable stages of the same process`,

	construction: `- The same physical space must be recognizable in every scene
- Progression must be spatial and material: what is present now that wasn't before
- Don't skip stages — if scene 2 shows structure, scene 3 can't return to bare foundations`,

	before_after: `- The same physical space must anchor every scene
- Progression must be visible and directional — no returning to a previous state
- Each scene marks one clear step toward the final contrast`,

	restoration: `- The same object or surface must be identifiable across all scenes
- Progression must be tactile and directional: damage → method → recovered state
- Don't show the final result early — earn it step by step`,

	makeover: `- The same space or subject must carry through all scenes
- Each scene marks one visible step in the upgrade — no skipping, no backtracking
- The payoff only works if the starting point was clearly established`,

	what_if: `- Every scene must follow from the same alternate premise — no drifting back toward reality
- Escalate consequences rather than introducing a second premise
- The viewer must be able to trace the "what if" logic from scene 1 to the payoff`,

	mashup: `- Both worlds must remain visible throughout — don't let one element fade after scene 1
- Each scene should escalate the specific collision between the two worlds
- The final scene must pay off the mashup, not resolve into one world alone`,

	absurd: `- Stay committed to the one premise — don't add a second absurd element mid-script
- Each scene must follow as a direct consequence of the original premise
- Escalation must feel inevitable, not random`,

	body: `- The physical state must escalate or transform linearly — no bouncing between states
- Each scene is one step deeper into the same bodily experience
- The arc must feel like one continuous physical progression`,

	mental: `- The psychological state must build in one direction — no mood resets between scenes
- Each scene adds one behavioral or perceptual step deeper into the same state
- The arc must be traceable from the opening sensation to the final consequence`,

	pov: `- The subjective experience must feel continuous — one body, one moment, unbroken
- Each scene advances the same sensory or emotional arc
- Do not cut to an external observer — stay inside the experience throughout`,

	dreamcore: `- Each space should feel like the next room in the same dream, not a different dream
- Continuity is tonal: same palette, same emotional weight, same quality of strangeness
- Emotional and atmospheric thread — not narrative escalation`,

	liminal: `- Each scene should feel like the next space in the same building or system
- Unease must deepen without explanation — let the spaces escalate it
- Maintain consistent flat light, emptiness, and implied silence across all scenes`,

	weirdcore: `- Anomalies must compound — what was ambiguous in scene 1 should escalate by the end
- Keep the same visual register: childlike, flat affect, internet-born
- The broken rules should feel related, not random — a consistent system of wrongness`,

	analog_horror: `- Maintain the document or recording frame throughout — every scene is evidence
- Anomalies must accumulate — ambiguous in scene 1, undeniable by the final scene
- Keep the same archival register: dates, sources, specific observed details`,

	archive_vhs: `- Maintain the recovered-document register across all scenes
- Each scene is the next tape, the next timestamp, the next observation
- The continuity is archival: same source, same subject, sequential documentation`,

	ps2: `- Maintain the game-world register across all scenes — same zone, same system rules
- Progression feels like moving through levels, not switching games
- The same spatial logic and visual register should carry throughout`,

	disposable_film: `- Keep all scenes inside the same memory or evening — one roll of film, one night
- Intimacy and spontaneity must stay consistent — no polished retrospective shots
- Each scene is the next frame in the same real moment, not a different memory`,

	editorial: `- Visual continuity through palette, light direction, and composition — not story
- Each scene is the next spread in the same editorial session
- Maintain the same styling, mood, and product world throughout`,
};

export function buildContinuityRule(visualStyle: CanonicalVisualStyle): string {
	const extension = CONTINUITY_EXTENSION[visualStyle];
	if (!extension) return SCENE_CONTINUITY_RULES;
	return `${SCENE_CONTINUITY_RULES}

STYLE-SPECIFIC CONTINUITY:
${extension}`;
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

const CTA_HINT_BY_STYLE: Partial<Record<CanonicalVisualStyle, string>> = {
	absurd: "Ask who would win, what they think of the premise, or what they'd have done differently — deadpan tone",
	mashup: "Ask what other collision they'd want to see, or who would dominate in this world",
	what_if: "Open a new curiosity gap — what if a different variable changed instead",
	historical: "Ask what they would have done, or if they knew this fact",
	science: "Ask if they've experienced this, or challenge them to share with someone who doesn't know",
	documentary: "Ask if they knew this, or what surprised them most",
	body: "Ask if they've ever felt this, or know someone who has",
	mental: "Ask what their version of this is, or if they recognize the sign in themselves",
	pov: "Ask what they would have done in the same situation",
	before_after: "Ask if they have a project like this, or what they'd transform first",
	makeover: "Ask what they'd change first, or if they'd dare",
	restoration: "Ask what they'd restore if they could, or what object they'd save",
	construction: "Ask what they're building, or what phase they're in",
	street_interview: "Leave a resonant open question that echoes the speaker's core lesson",
	analog_horror: "Leave an unsettling open question that the viewer can't shake",
	archive_vhs: "Ask if they believe it, or what they would do if they found this recording",
};

export function buildCtaNarrationRule(
	visualStyle: CanonicalVisualStyle,
	options?: { isVlog?: boolean },
): string {
	const hint = CTA_HINT_BY_STYLE[visualStyle] ?? "Ask a question tied directly to the core premise of the video";
	const delivery = options?.isVlog
		? "For vlog, the creator should deliver this face-camera as a natural reaction to what just happened, not as a marketing CTA."
		: "It should feel like the final thought of the video, not a platform CTA.";
	return `FINAL ENGAGEMENT RULE — For any scene where storyPhase=cta:
- The narration must combine the visual payoff with a specific comment trigger: a choice, dilemma, contradiction, open question, or "what would you do?" moment.
- ${hint}
- ${delivery}
- Forbidden: "Abonne-toi", "Like si", "Partage si", "Commente si" — no explicit platform mechanics
- NO preamble, NO setup, NO recap — drop straight into the question or statement
  → ≤5s scene: one line only, no filler whatsoever
  → 7s–10s scene: you may open with ONE specific callback line that names a detail from the video, then the question — 2 sentences absolute max. Never pad to fill the duration.
- Tone must match the rest of the video (deadpan for absurd, emotional for mental, factual for documentary)
- BAD: "N'oublie pas de t'abonner pour plus de contenu !" ← platform ask, kills the vibe
- BAD: "C'était incroyable, non ?" ← generic, no specificity
- BAD: "La menace arrive." ← payoff only, no social trigger
- BAD (7s): "Ce qui vient de se passer est assez incroyable. Beaucoup de choses ont eu lieu. Et toi qu'est-ce que tu en penses ?" ← 3 filler sentences before a generic question
- GOOD (absurd 5s): "Et toi t'aurais vu qui gagner ?"
- GOOD (absurd 7s): "Dix essais. Zéro victoire. Et toi t'aurais vu qui gagner ?"
- GOOD (what_if 5s): "Et si c'était les loyers à la place ?"
- GOOD (body 5s): "T'as déjà ressenti ça avant de dormir ?"
- GOOD (vlog 5s): "Ok, là je cours ou je continue de filmer ?"
- GOOD (historical 10s): "7 000 défenseurs contre 80 000. T'aurais tenu jusqu'au bout ou t'aurais fui ?"`;
}

// Style-specific structural templates injected into the quality-retry narration repair instruction.
// These replace the generic "action → reaction → contrast" template with a formula that matches
// what makes each style's narration credible and viral.
export function buildNarrationRepairTemplate(visualStyle: CanonicalVisualStyle): string {
	switch (visualStyle) {
		case "absurd":
			return "EFFORT or PLAN (sell how elaborate or committed it was) → ATTEMPT (what they actually tried) → DEADPAN RESULT (the immediate failure or non-event, stated flat). The gap between the preparation and the outcome IS the joke — sell both sides.";
		case "historical":
			return "NAMED ACTOR or GROUP + SPECIFIC ACTION (named, dated if possible) → IMMEDIATE CONSEQUENCE (number, named fallout, or what broke). Two factual anchors minimum — vague decline language is not narration.";
		case "science":
			return "MECHANISM (what is physically or biologically happening) → OBSERVABLE SYMPTOM (what the body, object, or world shows) → CONSEQUENCE or WHY IT MATTERS. Every sentence must describe something visible or measurable.";
		case "street_interview":
			return "SPECIFIC LIVED DETAIL (the exact moment, not a summary) → EMOTIONAL TURN (what shifted inside the speaker) → REALIZATION or DIRECT ADDRESS to camera. First person. Short breath groups. Natural speech rhythm.";
		case "mashup":
			return "WORLD A LOGIC active in the scene (the collision element from one world) → COLLISION WITH WORLD B (the impossible meet) → DEADPAN OBSERVATION of the gap. Both worlds must remain readable.";
		case "what_if":
			return "ALTERNATE WORLD RULE in effect right now (show it, don't announce it) → SPECIFIC CONSEQUENCE it produces in this beat → ESCALATION or OPEN LOOP toward the next scene.";
		case "mental":
			return "BEHAVIOR or PERCEPTION SHIFT (name it through action, not a psychological label) → WHAT TRIGGERED IT → SPECIFIC DISRUPTED ROUTINE or SENSATION. Never say 'tu te sens anxieux' — show what the body or mind does instead.";
		case "body":
			return "SPECIFIC PHYSICAL SENSATION (body evidence: grip, breath, weight, heat — not a category) → WHAT THE BODY DOES NEXT → ESCALATION of the physical state. Stay inside the body.";
		case "documentary":
			return "SPECIFIC OBSERVABLE DETAIL (craft, material, tool, gesture — precise noun) → HOW IT WORKS or WHAT IT PRODUCES → RESULT or EARNED CONSEQUENCE. No admiration before the evidence.";
		case "pov":
			return "PHYSICAL SENSATION (specific body evidence: pressure, grip, cold, resistance — not a category label) → WHAT IT FORCES ON THE BODY (the immediate physical consequence) → INTERNAL REACTION or NEXT FORCED ACTION. Never describe what the camera already shows — add what the image cannot show: the fear, the hesitation, the thought forming.";
		case "liminal":
			return "SPATIAL OBSERVATION (what is wrong, absent, or impossible about this space — concrete detail, not mood) → SLOW RECOGNITION (the moment of registering the wrongness) → UNRESOLVED IMPLICATION (what it means, left open). Never use horror or fear vocabulary — describe the space, not the feeling.";
		case "dreamcore":
			return "SPECIFIC REMEMBERED OBJECT or SPACE (concrete noun, not vague nostalgia) → WHAT IT DOES TO THE NARRATOR (the involuntary reaction, physical or sensory) → DETAIL THAT MAKES IT FEEL NOT QUITE RIGHT. Precision beats fullness — one sharp thing is better than a list.";
		case "weirdcore":
			return "WRONG THING IN THE SCENE (the specific rule or object that should not exist — state it flat) → HOW THE NARRATOR REGISTERS IT (flat affect, not panic or excitement) → IMPLICATION or OPEN QUESTION (leave it unresolved). Keep it short and strange, not dramatic.";
		case "analog_horror":
			return "WHAT THE RECORDING SHOWS (the anomaly, stated as factual observation) → FAILED INTERPRETATION (what the narrator assumes it is — the wrong explanation) → WHAT IT ACTUALLY IMPLIES (the real threat, understated). Clinical register — no drama, no exclamation.";
		case "archive_vhs":
			return "TAPE EVIDENCE (what the recording captured — specific visual or audio detail) → CONTEXT (when, where, what it was supposed to document) → WHAT IT PROVES or WHAT IT CANNOT EXPLAIN. Documentary register — factual, not sensational.";
		default:
			return "SETUP (what the scene is specifically about — concrete, not vague) → ACTION or TENSION (what concretely happens — one discrete event) → CONSEQUENCE or OPEN LOOP (what it means or leaves unresolved). Every sentence adds new information the previous one did not.";
	}
}
