import type { ProjectBriefAnalysis } from "@framly/shared";
import type { CanonicalVisualStyle } from "../index";

// ── Knowledge family ──────────────────────────────────────────────────────────

function buildHistoricalRules(): string {
	return `FORMAT RULES — HISTORICAL:
- Hook = the single most counterintuitive or surprising fact from the historical record. Not the famous moment — the one the viewer did not expect.
  BAD: "Napoleon leads his army into battle." — expected setup
  GOOD: "Napoleon is 5'7" — taller than the average Frenchman of his time. The myth is backwards."
- Every scene must contain at least one NAMED ANCHOR: a person, institution, place, specific date, named mechanism, or named document.
- FORBIDDEN: purely atmospheric scenes with no named historical anchor ("soldiers march through foggy fields at dusk").
- Middle scenes must follow CAUSE → MECHANISM → CONSEQUENCE. Background → more background → climax is not a structure.
- Payoff must name a specific historical consequence that is still visible or relevant TODAY. The bridge from past to present is what makes it shareable.
  BAD: "The event changed history forever." — no named bridge
  GOOD: "The treaty signed in that room is still active law. It determines who owns part of the Mediterranean right now."`;
}

function buildScienceRules(): string {
	return `FORMAT RULES — SCIENCE:
- Hook = the counterintuitive or paradoxical finding — the one that challenges something the viewer believes is common sense.
  BAD: "Scientists study how X works." — setup, not hook
  GOOD: "The mechanism your body uses to protect you is what eventually destroys it." (with the specific name)
- Every scene must contain a MECHANISM: the specific physical, biological, chemical, or mathematical process. Vague cause-and-effect is forbidden.
- EVIDENCE STACKING: each scene adds one new proof, measurement, or mechanism. Never restate the same concept with a different number.
- Payoff must answer "what does this change about how I live?" — the practical consequence for the viewer.
  BAD: "Science continues to surprise us." — no practical bridge
  GOOD: "That's why the dose on your painkiller box is wrong by a factor of 3 for most adults."`;
}

function buildDocumentaryRules(): string {
	return `FORMAT RULES — DOCUMENTARY:
- Hook = the most uncomfortable or surprising thing that is actually happening right now, not the general topic.
  BAD: "This is a story about X." — framing, not a hook
  GOOD: "Every 11 seconds, one of these happens. Nobody is counting."
- Each scene must add observable EVIDENCE: a statistic, a named person, a place, a document, or a mechanism. "The situation is bad" is not evidence.
- Middle scenes: at least one must carry a VOICE that is not the narrator — an insider, a victim, a perpetrator, or a number that speaks for itself.
- Payoff: name the SYSTEMIC CAUSE, not just the symptom the viewer already saw in scene 1.
  BAD: "The problem persists." — restates scene 1
  GOOD: "It persists because the regulation that would stop it was written by the industry it was meant to regulate."`;
}

// ── Speculative family ────────────────────────────────────────────────────────

function buildWhatIfRules(): string {
	return `FORMAT RULES — WHAT-IF / SPECULATIVE (these override any conflicting storyboard rules from briefAnalysis):
- SCENE 1 = a single IMPOSSIBLE OBJECT in close-up — something that cannot exist in the real timeline. NOT a wide establishing shot of the alternate world. NOT a city panorama. NOT a peaceful ambient scene. The specific impossible artifact, readable at a glance, is the hook.
  BAD: "Wide shot of Alexandria harbor with flying ships and crowds in togas" — ambient scenery, needs context, not scroll-stopping
  BAD: "The intact library of Alexandria with scholars working inside" — just ancient history, no visible divergence
  GOOD: "Close-up: toga-clad pilot's gloved hands adjusting a steam pressure gauge reading 1,947 PSI — a Roman numeral date stamp above it that should not exist"
  GOOD: "A printed immunization card dated 'Alexandrium Anno 847' held in frame — smallpox symbol struck through — a queue of healthy children behind it"
  The impossible object forces the question instantly. Context is narration's job, not scene 1's job.
- The divergence point must be VISIBLE in scene 1 — not explained in narration afterwards.
- FORBIDDEN SCENE TYPE: pure cinematic transitions (time-lapse dissolve, architecture morphing into architecture). These are montage techniques, not filmable story beats. If a timeline shift must be communicated, embed it as a revelation inside a scene that has its own dramatic subject.
- EVIDENCE STACKING — each middle scene must add ONE SPECIFIC INVENTION, PRACTICE, or CONSEQUENCE that exists only in this timeline. Class-level labels are forbidden.
  BAD: "steam-powered vehicles, automatic fountains, animated markets" — vague class labels, not specific anomalies
  GOOD: "a water-logic computing engine the size of a building, routing grain distribution across seven cities via pressure tubes"
  GOOD: "a Greek physician with a printed immunization record, a queue of children waiting — smallpox a footnote by 900 AD"
- NO TWO CONSECUTIVE WIDE PANORAMIC SHOTS: if scene N is a city panoramic, scene N+1 must be a close interior with a specific anomalous object or person.
- STRUCTURAL TURN REQUIRED — no more than 2 consecutive evidence beats (scenes with narrativeRole containing "Evidence", "Context", or "Bridge"). After 2 evidence scenes, the next scene must be a structural turn: a Divergence Turn (show what the timeline split made possible — a specific institution, technology, or global reach that only exists in this world), a Consequence Turn (show a human consequence at scale — life expectancy, literacy, a war that never happened), or a direct factual contrast setup. Do not jump from 5 evidence beats straight to Present Reality Contrast — the arc must build before it lands.
  BAD: Evidence 1 (library) → Evidence 2 (street) → Evidence 3 (medicine) → Evidence 4 (observatory) → Evidence 5 (market) → Present Reality Contrast — flat list, no arc
  GOOD: Evidence 1 (specific impossible machine) → Evidence 2 (specific medical achievement) → Divergence Turn (the moment the timelines split — the single decision or invention that changed everything) → Consequence Turn (what the world looks like as a result, at scale) → Present Reality Contrast
- PRESENT REALITY CONTRAST (the final scene with role Loss Payoff or Present Reality Contrast) — MUST return to our actual present, not continue inside the alternate timeline. The viewer just saw what the world could have been — now show them what we actually have. This contrast IS the emotional payoff.
  BAD: "Advanced medicine saves a patient in the alternate timeline's hospital" — still in the alternate world; this is one more evidence beat, not a payoff, no contrast, no loss
  BAD: "The alternate world's city bathed in golden light" — still observing the alternate world, zero contrast, zero loss
  GOOD: Cut to present — a 2024 hospital ICU still fighting a disease that would have been eradicated 1,700 years earlier in this timeline.
  GOOD: Cut to present — the ruins, the empty site, the dark coast — against the thriving alternate city we just saw. A candle extinguished.
  GOOD: A direct factual cut: "In this timeline: clean water in every city by 200 AD. In ours: 2 billion people still lack it in 2024."
  The gap between the two worlds IS the payoff. The final scene lives in OUR world, not theirs.`;
}

function buildMashupRules(): string {
	return `FORMAT RULES — MASHUP / WORLD COLLISION:
- Scene 1 must establish BOTH POLES of the collision in full — the premise requires both elements immediately visible, without context or explanation.
  BAD: "A person approaches something unusual." — premise invisible
  GOOD: "A medieval knight at a contemporary open-plan office, filling out a performance review in chain mail, clanking against the keyboard."
- Each scene must ESCALATE — not repeat. Scene N+1 adds a new layer of impossibility or consequence, not more of the same collision.
- The Turn scene must fully SUBVERT the viewer's understanding of what the concept is about.
- PAYOFF = the punchline or the final impossible consequence. Not a reaction shot. The final image IS the point.
- FORBIDDEN: scenes that describe how funny something is; "the strangeness continues" atmospheric beats; reaction shots as sole scene content.`;
}

// ── Transformation family ─────────────────────────────────────────────────────

function buildTransformationRules(style: CanonicalVisualStyle): string {
	const label =
		style === "restoration"
			? "RESTORATION"
			: style === "makeover"
				? "MAKEOVER"
				: style === "before_after"
					? "BEFORE/AFTER"
					: "CONSTRUCTION";

	return `FORMAT RULES — TRANSFORMATION (${label}):
- The "before" state must be shown with SPECIFIC DEFECTS, not vague degradation.
  BAD: "The space looks old and worn." — no specifics
  GOOD: "Exposed wiring hanging from a ceiling gap, a floor-to-ceiling damp stain on the north wall, one window boarded shut with plywood."
- Each process scene must show a SPECIFIC METHOD or DECISION, not just "work happening."
  BAD: "Workers renovate the space." — no specificity
  GOOD: "A plasterer applies a scratch coat directly over the damp wall, skipping primer — the decision that will matter in 6 months."
- The reveal MUST callback to the SAME SPECIFIC DETAILS from the before state, now resolved. The correspondence is what makes the transformation satisfying.
  BAD: reveal shows a different angle or room never seen before
  GOOD: the same cracked wall now smooth; the same boarded window now open and lit
- FORBIDDEN: reveals that establish a new space; process scenes with no named technique.${style === "makeover" ? "\n- The subject's reaction to the reveal is part of the payoff — show it, do not only show the result." : ""}${style === "restoration" ? "\n- The original state must tell a story that motivates the restoration. The history of the object is the emotional engine." : ""}`;
}

// ── Embodied family ───────────────────────────────────────────────────────────

function buildPovRules(): string {
	return `FORMAT RULES — POV / FIRST-PERSON IMMERSIVE:
- Scene 1 = already INSIDE the situation. The viewer is there, not arriving.
  BAD: "Approaching the cave entrance." — arrival is not inside
  GOOD: "Already inside — walls 40 cm apart, torch showing a passage that narrows further ahead."
- Every scene must contain a PHYSICAL OBSTACLE, SENSORY EVENT, or SPATIAL CONSTRAINT — what the camera encounters, not what it observes from a distance.
- FORBIDDEN: scenes where the POV character only "looks at" or "observes" something — they must touch, squeeze through, reach for, react physically, or encounter something that forces a decision.
- Pacing: short scenes (3s) for pure physical impact; longer scenes (7–10s) for exploration, with environmental events filling every motion clause.`;
}

function buildEmbodiedRules(style: CanonicalVisualStyle): string {
	if (style === "pov") return buildPovRules();
	const label = style === "body" ? "BODY / PHYSICAL SENSATION" : "MENTAL / PSYCHOLOGICAL";
	return `FORMAT RULES — ${label}:
- Scene 1 = the viewer IS the sensation, not observing someone who has it.
  BAD: "A person feels anxious walking down the corridor." — third-person observation
  GOOD: "The hallway is shorter than you left it. The exit is closer than it should be."
- Each scene must introduce a NEW SENSORY OR PERCEPTUAL EVENT — not a continuation of the same state at higher intensity.
- Progression: recognizable discomfort → intensification → distortion → shift or consequence. Skipping steps flattens the arc.
- Payoff: a concrete change in physical or perceptual state. Not a metaphor — the body or the perception has shifted. Show what is now different.`;
}

// ── Atmospheric family ────────────────────────────────────────────────────────

function buildAtmosphericRules(style: CanonicalVisualStyle): string {
	if (style === "disposable_film") {
		return `FORMAT RULES — DISPOSABLE FILM / MEMORY TEXTURE:
- Scene 1 = a SPECIFIC SENSORY OBJECT that carries the emotional weight of the memory — not a mood-setter, not an establishing shot. The one concrete thing that makes the viewer recognize a feeling they forgot they had.
  GOOD: "a polaroid face-down in a drawer, sun-bleached edges — turned over to reveal a face from a summer three decades ago"
  GOOD: "a cassette label in ballpoint handwriting, a partial date, a sticker half-peeled — it plays before you know what it is"
  BAD: "nostalgic warm light, soft grain, kids playing in a backyard" — ambient mood, not a memory object
- Each scene adds ONE SPECIFIC TEXTURE, OBJECT, or EPHEMERAL DETAIL — the kind that exists in personal memory but not on the internet.
  BAD: "warm tones, grain, soft nostalgia" — atmospheric label, not filmable
  GOOD: "a hotel keycard for a room number nobody remembers, a breakfast receipt with someone's handwriting in the margin, a carpet color that no longer exists"
- PROGRESSION: from specific object → the context of the memory → what is absent. Each scene reveals more of what the memory is actually about.
- PAYOFF = the image that reveals whose memory this is or what was lost. Not more texture — a specific human fact.
  BAD: "the grain fades, the warmth lingers, the last frame dissolves" — atmospheric dissolve, no landing
  GOOD: "the polaroid from scene 1 is in the hands of someone who doesn't recognize the face. The summer is gone."`;
	}

	const base = `FORMAT RULES — ATMOSPHERIC (${style.toUpperCase()}):
- The visual style IS the grammar — but each scene must add a NEW LAYER of wrongness, dissonance, or depth. "More of the same atmosphere" is not escalation.
- PROGRESSION RULE: strangeness must escalate through SPECIFIC VISUAL DETAILS, not through abstract mood labels.
  BAD: scene 1 = empty hallway → scene 2 = slightly more empty hallway → scene 3 = same hallway "but more eerie"
  GOOD: scene 1 = empty hallway → scene 2 = every door ajar, no one visible → scene 3 = one door has a child's drawing of THIS hallway, dated three years from now
- DISCOVERY RULE: at least one middle scene must contain a SPECIFIC ANOMALOUS OBJECT or DETAIL that recontextualizes all previous scenes. Not "something feels wrong" — a thing that was always there and now changes meaning.
- Final scene: leave something UNRESOLVED that the viewer cannot answer, not a question the narration asks explicitly.`;

	if (style === "dreamcore") {
		return `${base}
- DREAMCORE DISTINCTION: the "wrongness" here is not dread but uncanny familiarity — a place or object that feels like a memory that cannot be located. Avoid horror logic (evidence of danger). Lean into impossible warmth: the corridor is too bright, the garden too quiet, the toy from a childhood that was not yours. Each anomaly should feel inviting, not threatening.
- Final scene: an image too vivid, too still, too warm to be real — but feels like a specific memory.`;
	}

	if (style === "analog_horror" || style === "archive_vhs") {
		return `${base}
- FOUND FOOTAGE RULE: every scene must feel like a document recorded by someone who is no longer present. The provenance of the footage IS part of the content.
- FORBIDDEN: clean, omniscient, or uninterrupted camera work. Degradation, glitches, and interruptions are narrative signals, not decoration.`;
	}

	if (style === "weirdcore") {
		return `${base}
- LOGIC VIOLATION RULE: each scene must violate a DIFFERENT logical rule (scale, causality, object behavior, social norms, language). Violating the same rule twice is repetition, not escalation.
- Final scene must introduce a logic violation that recontextualizes all previous scenes.`;
	}

	if (style === "ps2") {
		return `${base}
- DIGITAL ARCHAEOLOGY RULE: each scene must feel like a zone from a game that was released but never finished — corridors that end without explanation, loading screens for empty areas, NPCs stuck on their last dialogue line.
- The glitch or void is the content. What is absent or broken matters more than what is present.`;
	}

	return base;
}

// ── Absurd / Humor ────────────────────────────────────────────────────────────

function buildAbsurdRules(): string {
	return `FORMAT RULES — ABSURD / COMEDY:
- Scene 1 must establish the FULL ABSURD PREMISE — both poles of the contrast visible immediately. The joke cannot be built toward.
  BAD: "Something unusual is happening." — premise invisible
  GOOD: "A medieval trebuchet on the roof of a corporate headquarters, labeled 'QUARTERLY PERFORMANCE INCENTIVE'."
- Each scene must ESCALATE — never repeat. The next scene adds a new layer of impossibility or consequence, not more of the same absurdity.
- The Turn scene must be a FULL SUBVERSION: what the viewer thought the joke was about changes entirely.
- PAYOFF = the punchline. Not a reaction shot. Not a summary. The final line and image ARE the joke. Nothing comes after the punchline.
- FORBIDDEN: scenes that describe how funny something is; "the chaos continues" atmospheric beats; reaction shots as the only content.
- DENSITY: even 3s scenes must contain setup + punchline. One beat alone is not a joke.`;
}

// ── Portrait / Editorial ──────────────────────────────────────────────────────

function buildEditorialRules(): string {
	return `FORMAT RULES — EDITORIAL / FASHION:
- Scene 1 = the single most arresting visual in the sequence — not context, not an establishing shot. The frame IS the hook.
- Each scene must add a new layer of meaning: a detail that reveals character, tension, or a visual contradiction not visible before.
- TENSION RULE: at least one scene must carry a VISIBLE TENSION between subject and environment, wardrobe, or posture. Static beauty without tension is decoration.
- Payoff = a decisive moment or closing image that crystallizes everything before it. Not a wide location shot.
- FORBIDDEN: sequences where every scene is the same distance and framing; context-only scenes without the subject.`;
}

// ── Street Interview ──────────────────────────────────────────────────────────

function buildStreetInterviewFormatRules(): string {
	return `FORMAT RULES — STREET INTERVIEW:
- Scene 1 = the MOST SURPRISING or contradictory response in the sequence. Save nothing for later — the hook must make the viewer need to hear the others.
- No scene is just "another person answers" — each response must add a NEW DIMENSION: a contradiction, an unexpected agreement, a specific personal story, a visible emotion.
- The Turn scene = the response that fully reverses or recontextualizes the expectation built by all previous answers.
- Payoff = a synthesis, an irony, or a final contradiction. Not one more answer that agrees with the others.
- FORBIDDEN: sequences where every person gives a variation of the same answer; setup scenes where only the question is visible.`;
}

// ── Proof-mode refinements ────────────────────────────────────────────────────

function buildProofModeRefinement(
	proofMode: ProjectBriefAnalysis["productionHints"]["proofMode"],
): string {
	switch (proofMode) {
		case "contrast":
			return `PROOF MODE — CONTRAST: the "before" state must be shown with specific named defects. The "after" must callback to those exact same details, now resolved. Generic "improvement" without a named anchor is not contrast.`;
		case "process":
			return `PROOF MODE — PROCESS: each middle scene must show one named mechanism, technique, or step — not just "work happening". The viewer must understand WHY that specific step matters. Skipping the mechanism is forbidden.`;
		case "accumulation":
			return `PROOF MODE — ACCUMULATION: each scene adds exactly ONE new named fact, measurement, or named entity. Restating the same claim with different wording is not accumulation — it is padding. Every beat must advance the evidence stack.`;
		case "testimony":
			return `PROOF MODE — TESTIMONY: each scene carries a distinct human voice or perspective. No two consecutive scenes may present the same point of view. Synthesis or irony between voices is the payoff, not repetition.`;
		case "atmosphere":
			return `PROOF MODE — ATMOSPHERE: there is no argumentative proof to build. Each scene adds one new layer of texture, sensation, or spatial detail. "More of the same mood" is not progression — escalate through specific objects or spatial discoveries.`;
		default:
			return "";
	}
}

// ── Main export ───────────────────────────────────────────────────────────────

export function buildFormatCreativeRules(
	visualStyle: CanonicalVisualStyle,
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	const proofMode = briefAnalysis?.productionHints.proofMode ?? null;
	const proofRefinement = buildProofModeRefinement(proofMode);

	function withProof(base: string): string {
		return proofRefinement ? `${base}\n\n${proofRefinement}` : base;
	}

	switch (visualStyle) {
		case "historical":
			return withProof(buildHistoricalRules());
		case "science":
			return withProof(buildScienceRules());
		case "documentary":
			return withProof(buildDocumentaryRules());
		case "what_if":
			return buildWhatIfRules();
		case "mashup":
			return buildMashupRules();
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return withProof(buildTransformationRules(visualStyle));
		case "pov":
		case "body":
		case "mental":
			return buildEmbodiedRules(visualStyle);
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
			return withProof(buildAtmosphericRules(visualStyle));
		case "absurd":
			return buildAbsurdRules();
		case "editorial":
			return buildEditorialRules();
		case "street_interview":
			return withProof(buildStreetInterviewFormatRules());
		default:
			return proofRefinement;
	}
}
