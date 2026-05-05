import { normalizeNarrativeRole, type ProjectBriefAnalysis, type SceneDurationOption } from "@framly/shared";
import type { CanonicalVisualStyle } from "../index";

// ── Generic fallback role sets ────────────────────────────────────────────────

const GENERIC_ROLE_SETS: Record<number, string[]> = {
	1: ["Decisive beat"],
	2: ["Hook", "Payoff"],
	3: ["Hook", "Development", "Payoff"],
	4: ["Hook", "Setup", "Turn", "Payoff"],
	5: ["Hook", "Setup", "Development", "Turn", "Payoff"],
	6: ["Hook", "Setup", "Development 1", "Development 2", "Turn", "Payoff"],
	7: [
		"Hook",
		"Setup",
		"Development 1",
		"Development 2",
		"Escalation",
		"Turn",
		"Payoff",
	],
};

// ── Vlog role sets ────────────────────────────────────────────────────────────
// Format-driven, not style-driven: vlogs are identified by format=vlog / cameraMode=phone_vlog.
// Every role is interaction-based — the creator acts, encounters, or reacts.

// Vlog roles describe TYPES OF MOMENT to capture, not steps in a causal narrative.
// The logic is montage (best-of curation), not linear story progression.
// Each role name should answer: "what kind of moment is this, picked from the full experience?"
// Arc order derived from chloe.vs.history structure:
// visual shock → iconic element (own scene) → tension/proof → human/emotional → education/object
// → unexpected → decision → SCALE CLIMAX (second-to-last) → CTA
// Scale reveal is the climax beat, not an early setup — it lands maximum impact just before the payoff.
// "Iconic Signal Encounter" = dedicated scene for the shareable element (plague doctor, key figure, iconic prop in action).
const VLOG_ROLE_SETS: Record<number, string[]> = {
	1: ["Scroll-Stop Hook"],
	2: ["Scroll-Stop Hook", "Direct Address Payoff"],
	3: ["Scroll-Stop Hook", "Human Friction Beat", "Direct Address Payoff"],
	4: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Human Friction Beat", "Direct Address Payoff"],
	5: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Human Friction Beat", "Scale Reveal Climax", "Direct Address Payoff"],
	6: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Peak Tension Moment", "Human Friction Beat", "Scale Reveal Climax", "Direct Address Payoff"],
	7: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Peak Tension Moment", "Human Friction Beat", "Decision or Escape Beat", "Scale Reveal Climax", "Direct Address Payoff"],
	8: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Peak Tension Moment", "Human Friction Beat", "Iconic Object Reveal", "Decision or Escape Beat", "Scale Reveal Climax", "Direct Address Payoff"],
	9: ["Scroll-Stop Hook", "Iconic Signal Encounter", "Peak Tension Moment", "Human Friction Beat", "Iconic Object Reveal", "Unexpected Discovery", "Decision or Escape Beat", "Scale Reveal Climax", "Direct Address Payoff"],
};

// ── Format-specific role sets ─────────────────────────────────────────────────
// Each entry maps scene count → ordered role names.
// Counts outside these entries fall back to the generic set.

const STYLE_ROLE_SETS: Partial<Record<CanonicalVisualStyle, Record<number, string[]>>> = {
	// ── Knowledge ──────────────────────────────────────────────────────────────
	// Arc: counterintuitive hook → iconic evidence (own scene, position 2) → mechanism build → turning point → present-day revelation (climax)
	historical: {
		3: ["Counterintuitive Hook", "Mechanism Reveal", "Present Day Revelation"],
		4: ["Counterintuitive Hook", "Iconic Evidence Moment", "Mechanism Reveal", "Present Day Revelation"],
		5: ["Counterintuitive Hook", "Iconic Evidence Moment", "Historical Context", "Mechanism Reveal", "Present Day Revelation"],
		6: ["Counterintuitive Hook", "Iconic Evidence Moment", "Historical Context", "Mechanism Build", "Turning Point", "Present Day Revelation"],
		7: ["Counterintuitive Hook", "Iconic Evidence Moment", "Historical Context", "Mechanism Build", "Mechanism Escalation", "Turning Point", "Present Day Revelation"],
	},
	// Arc: paradox hook → visual proof (phenomenon visible, position 2) → mechanism build → mind-bending consequence (climax)
	science: {
		3: ["Paradox Hook", "Visual Proof", "Mind-Bending Consequence"],
		4: ["Paradox Hook", "Visual Proof", "Mechanism Build", "Mind-Bending Consequence"],
		5: ["Paradox Hook", "Visual Proof", "Mechanism Build", "Proof Build", "Mind-Bending Consequence"],
		6: ["Paradox Hook", "Visual Proof", "Mechanism Setup", "Proof 1", "Proof 2", "Mind-Bending Consequence"],
		7: ["Paradox Hook", "Visual Proof", "Mechanism Setup", "Proof 1", "Proof 2", "Escalation", "Mind-Bending Consequence"],
	},
	// Arc: provocative hook → human face (emotion before evidence, position 2) → evidence stack → systemic revelation (climax)
	documentary: {
		3: ["Provocative Hook", "Human Face", "Systemic Revelation"],
		4: ["Provocative Hook", "Human Face", "Evidence Build", "Systemic Revelation"],
		5: ["Provocative Hook", "Human Face", "Evidence 1", "Evidence 2", "Systemic Revelation"],
		6: ["Provocative Hook", "Human Face", "Evidence 1", "Evidence 2", "Turning Point", "Systemic Revelation"],
		7: ["Provocative Hook", "Human Face", "Evidence 1", "Evidence 2", "Insider Voice", "Turning Point", "Systemic Revelation"],
	},

	// ── Speculative ────────────────────────────────────────────────────────────
	// Arc: extreme consequence first (hook shows outcome) → alternate reality visual (position 2) → cascade builds mechanism → present reality shock (climax)
	what_if: {
		3: ["Extreme Consequence Hook", "Cascade Build", "Present Reality Shock"],
		4: ["Extreme Consequence Hook", "Alternate Reality Visual", "Cascade Build", "Present Reality Shock"],
		5: ["Extreme Consequence Hook", "Alternate Reality Visual", "Cascade 1", "Cascade 2", "Present Reality Shock"],
		6: ["Extreme Consequence Hook", "Alternate Reality Visual", "Cascade 1", "Cascade 2", "Divergence Turn", "Present Reality Shock"],
		7: ["Extreme Consequence Hook", "Alternate Reality Visual", "Cascade 1", "Cascade 2", "Cascade 3", "Divergence Turn", "Present Reality Shock"],
	},
	// Arc: world collision → world anchors → clash escalation → peak absurdity climax (second-to-last) → absurd consequence
	mashup: {
		3: ["World Collision Hook", "Impossible Encounter", "Absurd Consequence"],
		4: ["World Collision Hook", "World A Anchor", "Peak Absurdity Climax", "Absurd Consequence"],
		5: ["World Collision Hook", "World A Anchor", "World B Anchor", "Peak Absurdity Climax", "Absurd Consequence"],
		6: ["World Collision Hook", "World A Anchor", "World B Anchor", "Clash Escalation", "Peak Absurdity Climax", "Absurd Consequence"],
		7: ["World Collision Hook", "World A Anchor", "World B Anchor", "Clash 1", "Clash 2", "Peak Absurdity Climax", "Absurd Consequence"],
	},

	// ── Tutorial ──────────────────────────────────────────────────────────────
	// Arc: finished result first (hook) → active preparation → sequential technique steps → critical moment → final reveal
	// Generic: works for any recipe, DIY, craft, or skill tutorial regardless of performer (human, animal, character).
	// Camera: fixed at workspace level throughout; close-ups only during critical moment.
	tutorial: {
		3: ["Result Hook", "Technique Step", "Final Reveal"],
		4: ["Result Hook", "Technique Step 1", "Critical Moment", "Final Reveal"],
		5: ["Result Hook", "Preparation Step", "Technique Step", "Critical Moment", "Final Reveal"],
		6: ["Result Hook", "Preparation Step", "Technique Step 1", "Technique Step 2", "Critical Moment", "Final Reveal"],
		7: ["Result Hook", "Preparation Step", "Technique Step 1", "Technique Step 2", "Technique Step 3", "Critical Moment", "Final Reveal"],
	},

	// ── Transformation ─────────────────────────────────────────────────────────
	construction: {
		3: ["Before State Hook", "Build Process", "Reveal Payoff"],
		4: ["Before State Hook", "Build Start", "Progress Build", "Reveal Payoff"],
		5: ["Before State Hook", "Build Start", "Key Stage", "Critical Moment", "Reveal Payoff"],
		6: ["Before State Hook", "Build Start", "Key Stage 1", "Key Stage 2", "Critical Moment", "Reveal Payoff"],
		7: ["Before State Hook", "Breakdown Assessment", "Build Start", "Key Stage 1", "Key Stage 2", "Critical Moment", "Reveal Payoff"],
	},
	before_after: {
		3: ["Before State Hook", "Contrast Bridge", "After Reveal"],
		4: ["Before State Hook", "Problem Context", "Contrast Bridge", "After Reveal"],
		5: ["Before State Hook", "Problem Context", "Process Glimpse", "Contrast Bridge", "After Reveal"],
		6: ["Before State Hook", "Problem Context", "Process Glimpse", "Critical Moment", "Contrast Bridge", "After Reveal"],
		7: ["Before State Hook", "Problem Context", "Process 1", "Process 2", "Critical Moment", "Contrast Bridge", "After Reveal"],
	},
	restoration: {
		3: ["Degraded State Hook", "Restoration Process", "Reveal Payoff"],
		4: ["Degraded State Hook", "Assessment", "Restoration Process", "Reveal Payoff"],
		5: ["Degraded State Hook", "Assessment", "Key Technique", "Critical Moment", "Reveal Payoff"],
		6: ["Degraded State Hook", "Assessment", "Technique 1", "Technique 2", "Critical Moment", "Reveal Payoff"],
		7: ["Degraded State Hook", "Assessment", "Technique 1", "Technique 2", "Setback", "Recovery", "Reveal Payoff"],
	},
	makeover: {
		3: ["Before State Hook", "Makeover Process", "Reveal Payoff"],
		4: ["Before State Hook", "Makeover Start", "Transformation Build", "Reveal Payoff"],
		5: ["Before State Hook", "Makeover Start", "Transformation Build", "Near-Reveal Tension", "Reveal Payoff"],
		6: ["Before State Hook", "Problem Assessment", "Makeover Start", "Transformation Build", "Near-Reveal Tension", "Reveal Payoff"],
		7: ["Before State Hook", "Problem Assessment", "Makeover Start", "Technique 1", "Technique 2", "Near-Reveal Tension", "Reveal Payoff"],
	},

	// ── Embodied ───────────────────────────────────────────────────────────────
	pov: {
		3: ["Immersive Entry Hook", "Escalation", "Payoff"],
		4: ["Immersive Entry Hook", "Exploration", "Escalation", "Payoff"],
		5: ["Immersive Entry Hook", "Exploration", "Discovery", "Escalation", "Payoff"],
		6: ["Immersive Entry Hook", "Approach", "Discovery", "Escalation", "Climax", "Aftermath"],
		7: ["Immersive Entry Hook", "Approach", "Discovery", "Obstacle", "Escalation", "Climax", "Aftermath"],
	},
	body: {
		3: ["Physical Sensation Hook", "Escalation", "Relief or Consequence"],
		4: ["Physical Sensation Hook", "Sensory Trigger", "Escalation", "Relief or Consequence"],
		5: ["Physical Sensation Hook", "Sensory Trigger", "Intensification", "Crisis", "Relief or Consequence"],
		6: ["Physical Sensation Hook", "Trigger", "Sensory Trigger", "Intensification", "Crisis", "Relief or Consequence"],
		7: ["Physical Sensation Hook", "Trigger", "Sensory Trigger", "Intensification", "Crisis", "Peak", "Relief or Consequence"],
	},
	mental: {
		3: ["Mental State Hook", "Deepening", "Shift or Resolution"],
		4: ["Mental State Hook", "Mental Escalation", "Deepening", "Shift or Resolution"],
		5: ["Mental State Hook", "Mental Escalation", "Deepening", "Distortion", "Shift or Resolution"],
		6: ["Mental State Hook", "Trigger", "Mental Escalation", "Deepening", "Distortion", "Shift or Resolution"],
		7: ["Mental State Hook", "Trigger", "Mental Escalation", "Deepening", "Distortion", "Crisis", "Shift or Resolution"],
	},

	// ── Atmospheric ────────────────────────────────────────────────────────────
	liminal: {
		3: ["Opening Dissonance", "Deepening", "Lingering"],
		4: ["Opening Dissonance", "Exploration", "Deepening", "Lingering"],
		5: ["Opening Dissonance", "Exploration", "Discovery", "Distortion", "Lingering"],
		6: ["Opening Dissonance", "Exploration", "Discovery", "Distortion", "Peak Wrongness", "Lingering"],
		7: ["Opening Dissonance", "Exploration", "Discovery", "Distortion", "Peak Wrongness", "Revelation", "Lingering"],
	},
	dreamcore: {
		3: ["Opening Wonder", "Memory Fragment", "Lingering"],
		4: ["Opening Wonder", "Memory Fragment", "Deepening", "Lingering"],
		5: ["Opening Wonder", "Memory Fragment", "Deepening", "Distortion", "Lingering"],
		6: ["Opening Wonder", "Memory 1", "Memory 2", "Deepening", "Distortion", "Lingering"],
		7: ["Opening Wonder", "Memory 1", "Memory 2", "Deepening", "Distortion", "Revelation", "Lingering"],
	},
	weirdcore: {
		3: ["Uncanny Hook", "Escalating Wrongness", "Unresolved Dread"],
		4: ["Uncanny Hook", "Wrong Logic 1", "Wrong Logic 2", "Unresolved Dread"],
		5: ["Uncanny Hook", "Wrong Logic 1", "Wrong Logic 2", "Peak Wrongness", "Unresolved Dread"],
		6: ["Uncanny Hook", "Wrong Logic 1", "Wrong Logic 2", "Wrong Logic 3", "Peak Wrongness", "Unresolved Dread"],
		7: ["Uncanny Hook", "Wrong Logic 1", "Wrong Logic 2", "Wrong Logic 3", "Peak Wrongness", "Near-Revelation", "Unresolved Dread"],
	},
	analog_horror: {
		3: ["Found Footage Hook", "Evidence Escalation", "Revelation Dread"],
		4: ["Found Footage Hook", "Anomaly Discovery", "Evidence Escalation", "Revelation Dread"],
		5: ["Found Footage Hook", "Anomaly Discovery", "Evidence Build", "Escalation", "Revelation Dread"],
		6: ["Found Footage Hook", "Context Artifact", "Anomaly Discovery", "Evidence Build", "Escalation", "Revelation Dread"],
		7: ["Found Footage Hook", "Context Artifact", "Anomaly 1", "Anomaly 2", "Evidence Build", "Escalation", "Revelation Dread"],
	},
	archive_vhs: {
		3: ["Recovered Document Hook", "Evidence Deepening", "Revelation"],
		4: ["Recovered Document Hook", "Context Evidence", "Evidence Build", "Revelation"],
		5: ["Recovered Document Hook", "Context Evidence", "Evidence 1", "Evidence 2", "Revelation"],
		6: ["Recovered Document Hook", "Context Evidence", "Evidence 1", "Evidence 2", "Escalation", "Revelation"],
		7: ["Recovered Document Hook", "Context Evidence", "Evidence 1", "Evidence 2", "Evidence 3", "Escalation", "Revelation"],
	},
	ps2: {
		3: ["Digital Space Hook", "Exploration", "Glitch Payoff"],
		4: ["Digital Space Hook", "Exploration", "Anomaly Discovery", "Glitch Payoff"],
		5: ["Digital Space Hook", "Exploration", "Anomaly Discovery", "Escalation", "Glitch Payoff"],
		6: ["Digital Space Hook", "Zone 1", "Zone 2", "Anomaly Discovery", "Escalation", "Glitch Payoff"],
		7: ["Digital Space Hook", "Zone 1", "Zone 2", "Anomaly Discovery", "Escalation", "Final Glitch", "Payoff"],
	},
	disposable_film: {
		3: ["Memory Hook", "Development", "Lingering Payoff"],
		4: ["Memory Hook", "Context", "Development", "Lingering Payoff"],
		5: ["Memory Hook", "Context", "Development", "Turning Point", "Lingering Payoff"],
		6: ["Memory Hook", "Context 1", "Context 2", "Development", "Turning Point", "Lingering Payoff"],
		7: ["Memory Hook", "Context 1", "Context 2", "Development 1", "Development 2", "Turning Point", "Lingering Payoff"],
	},

	// ── Humor ──────────────────────────────────────────────────────────────────
	absurd: {
		3: ["Absurd Premise Hook", "Escalation", "Punchline Payoff"],
		4: ["Absurd Premise Hook", "First Consequence", "Escalation", "Punchline Payoff"],
		5: ["Absurd Premise Hook", "First Consequence", "Escalation 1", "Escalation 2", "Punchline Payoff"],
		6: ["Absurd Premise Hook", "First Consequence", "Escalation 1", "Escalation 2", "Peak Absurdity", "Punchline Payoff"],
		7: ["Absurd Premise Hook", "First Consequence", "Escalation 1", "Escalation 2", "Peak Absurdity", "Subversion", "Punchline Payoff"],
	},

	// ── Portrait ───────────────────────────────────────────────────────────────
	editorial: {
		3: ["Visual Hook", "Tension Detail", "Closing Statement"],
		4: ["Visual Hook", "Subject Reveal", "Tension", "Closing Statement"],
		5: ["Visual Hook", "Subject Reveal", "Character Tension", "Decisive Moment", "Closing Statement"],
		6: ["Visual Hook", "Subject Reveal", "Character Tension", "Escalation", "Decisive Moment", "Closing Statement"],
		7: ["Visual Hook", "Subject Reveal", "Context", "Character Tension", "Escalation", "Decisive Moment", "Closing Statement"],
	},
	street_interview: {
		3: ["Surprising Answer Hook", "Contrasting Response", "Resolution or Irony"],
		4: ["Surprising Answer Hook", "Contrasting Voice", "Escalation", "Resolution or Irony"],
		5: ["Surprising Answer Hook", "Contrasting Voice 1", "Contrasting Voice 2", "Turn", "Resolution or Irony"],
		6: ["Surprising Answer Hook", "Voice 1", "Voice 2", "Voice 3", "Turn", "Resolution or Irony"],
		7: ["Surprising Answer Hook", "Voice 1", "Voice 2", "Voice 3", "Unexpected Agreement", "Turn", "Resolution or Irony"],
	},
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildExpandedRoleSet(baseRoles: string[], count: number): string[] {
	if (baseRoles.length >= count) return baseRoles.slice(0, count);
	if (baseRoles.length <= 2) {
		return [
			...baseRoles,
			...Array.from(
				{ length: count - baseRoles.length },
				() => baseRoles.at(-1) ?? "Payoff",
			),
		];
	}

	const head = baseRoles.slice(0, -1);
	const tail = baseRoles.slice(-1);
	const insertionCount = count - baseRoles.length;
	const expandedMiddle = Array.from(
		{ length: insertionCount },
		(_, index) => `Development ${index + 1}`,
	);
	return [...head, ...expandedMiddle, ...tail];
}

// ── Style pacing budgets ──────────────────────────────────────────────────────
// Determines the tempo of each visual style. Used to seed suggested durations
// before the storyboard LLM decides final per-scene values.

const STYLE_PACING: Partial<
	Record<CanonicalVisualStyle, { preferred: SceneDurationOption[]; description: string }>
> = {
	pov:              { preferred: [3, 5],  description: "fast-cut immersive: favor 3-5s, avoid 10s" },
	absurd:           { preferred: [3, 5],  description: "punchy comedy: favor 3-5s" },
	body:             { preferred: [3, 5],  description: "visceral fast-cut: favor 3-5s" },
	mashup:           { preferred: [3, 5],  description: "comedic collisions: favor 3-5s" },
	mental:           { preferred: [5, 7],  description: "introspective rhythm: favor 5-7s" },
	street_interview: { preferred: [5, 7],  description: "conversational testimony: favor 5-7s" },
	historical:       { preferred: [5, 7],  description: "measured documentary: favor 5-7s" },
	science:          { preferred: [5, 7],  description: "explanatory rhythm: favor 5-7s" },
	documentary:      { preferred: [5, 7],  description: "evidence-based: favor 5-7s" },
	what_if:          { preferred: [5, 7],  description: "speculative reasoning: favor 5-7s" },
	editorial:        { preferred: [5, 7],  description: "portrait rhythm: favor 5-7s" },
	tutorial:         { preferred: [5, 7],  description: "step-by-step tutorial: favor 5-7s, extend to 10s for critical technique" },
	construction:     { preferred: [5, 7],  description: "process rhythm: favor 5-7s" },
	before_after:     { preferred: [5, 7],  description: "contrast rhythm: favor 5-7s" },
	restoration:      { preferred: [5, 7],  description: "craft rhythm: favor 5-7s" },
	makeover:         { preferred: [5, 7],  description: "transformation rhythm: favor 5-7s" },
	disposable_film:  { preferred: [5, 7],  description: "nostalgic rhythm: favor 5-7s" },
	analog_horror:    { preferred: [5, 7],  description: "dread buildup: favor 5-7s" },
	archive_vhs:      { preferred: [5, 7],  description: "archival rhythm: favor 5-7s" },
	weirdcore:        { preferred: [5, 7],  description: "surreal rhythm: favor 5-7s" },
	ps2:              { preferred: [5, 7],  description: "digital exploration: favor 5-7s" },
	liminal:          { preferred: [7, 10], description: "atmospheric slow-burn: favor 7-10s" },
	dreamcore:        { preferred: [7, 10], description: "dreamy atmospheric: favor 7-10s" },
};

export function getStylePacingInstruction(
	visualStyle: CanonicalVisualStyle,
	isVlog?: boolean,
): string {
	if (isVlog) return "vlog pacing — hook=3-5s flexible; iconic encounter=7s; friction/decisions=5s; scale climax=7-10s; closing address=5-7s";
	const pacing = STYLE_PACING[visualStyle];
	return pacing
		? `${visualStyle} pacing — ${pacing.description}`
		: "default pacing — favor 5s per scene";
}

// ── Role → duration lookup table ─────────────────────────────────────────────
// Each entry maps a set of role keywords to a duration resolver.
// First match wins. Add new roles by adding a new entry — no if-chain editing needed.

type DurationContext = { isVlog: boolean; stylePrimary: SceneDurationOption; styleSecondary: SceneDurationOption };
type DurationResolver = (ctx: DurationContext) => SceneDurationOption;

const ROLE_DURATION_RULES: Array<{ keywords: string[]; resolve: DurationResolver }> = [
	{
		keywords: ["hook", "entry", "opening dissonance", "opening wonder"],
		resolve: ({ isVlog, stylePrimary }) => isVlog ? 3 : Math.min(stylePrimary, 5) as SceneDurationOption,
	},
	{
		keywords: ["payoff", "punchline", "aftertaste", "takeaway", "consequence", "relief"],
		resolve: () => 5,
	},
	{
		keywords: ["iconic signal", "iconic encounter", "iconic evidence", "alternate reality visual", "visual proof"],
		resolve: ({ isVlog, styleSecondary }) => isVlog ? 7 : styleSecondary,
	},
	{
		keywords: ["critical moment"],
		resolve: () => 10,
	},
	{
		keywords: ["technique step", "ingredients"],
		resolve: () => 7,
	},
	{
		keywords: ["reveal", "revelation", "climax", "turning point", "twist", "glitch payoff", "unresolved dread", "shift or resolution", "present reality shock", "mind-bending", "present day revelation"],
		resolve: ({ styleSecondary }) => Math.min(styleSecondary, 7) as SceneDurationOption,
	},
	{
		keywords: ["escalation", "peak", "crisis", "near-reveal", "tension", "danger", "decision", "escape", "friction"],
		resolve: ({ stylePrimary }) => stylePrimary,
	},
	{
		keywords: ["scale", "human", "emotional", "close-up", "direct address"],
		resolve: ({ styleSecondary }) => styleSecondary,
	},
	{
		keywords: ["interview", "lesson", "advice", "voice", "testimony"],
		resolve: () => 7,
	},
	{
		keywords: ["lingering", "deepening", "distortion", "aftermath", "exploration"],
		resolve: ({ stylePrimary, styleSecondary }) => styleSecondary >= 7 ? 7 : stylePrimary,
	},
];

// Maps a narrative role + visual style to a suggested scene duration.
// The storyboard LLM receives this as a starting point and can override it.
export function getNarrativeRolePreferredDuration(
	narrativeRole: string,
	visualStyle: CanonicalVisualStyle,
	isVlog?: boolean,
): SceneDurationOption {
	const role = (narrativeRole ?? "").toLowerCase();
	const stylePacing = isVlog ? { preferred: [5, 7] as SceneDurationOption[] } : STYLE_PACING[visualStyle];
	const stylePrimary = (stylePacing?.preferred[0] ?? 5) as SceneDurationOption;
	const styleSecondary = (stylePacing?.preferred[1] ?? 7) as SceneDurationOption;
	const ctx: DurationContext = { isVlog: !!isVlog, stylePrimary, styleSecondary };

	for (const { keywords, resolve } of ROLE_DURATION_RULES) {
		if (keywords.some((kw) => role.includes(kw))) return resolve(ctx);
	}
	return stylePrimary;
}

// ── Public API ────────────────────────────────────────────────────────────────

export function getNarrativeRoleSet(
	visualStyle: CanonicalVisualStyle,
	count: number,
	isVlog?: boolean,
): string[] {
	if (isVlog) {
		const roles = VLOG_ROLE_SETS[count] ?? VLOG_ROLE_SETS[7];
		return buildExpandedRoleSet(roles ?? [], count);
	}
	const styleSet = STYLE_ROLE_SETS[visualStyle];
	if (styleSet) {
		const roles = styleSet[count] ?? styleSet[7] ?? GENERIC_ROLE_SETS[7];
		return buildExpandedRoleSet(roles ?? [], count);
	}
	return buildExpandedRoleSet(
		GENERIC_ROLE_SETS[count] ?? GENERIC_ROLE_SETS[7] ?? ["Hook", "Payoff"],
		count,
	);
}

export function buildNarrativeRoleInstruction(
	visualStyle: CanonicalVisualStyle,
	briefAnalysis?: ProjectBriefAnalysis | null,
	options?: { isVlog?: boolean },
): string {
	const isVlog =
		options?.isVlog ||
		briefAnalysis?.format === "vlog" ||
		briefAnalysis?.cameraMode === "phone_vlog";
	// Only storyboard-level rules belong here — narration grammar is for the media writing pass.
	const storyboardRules = (briefAnalysis?.productionContract.storyboardRules ?? [])
		.map((rule) => rule.trim())
		.filter(Boolean)
		.slice(0, 8);
	const rulesText = storyboardRules.length
		? `\n- Story arc rules generated by briefAnalysis:\n${storyboardRules.map((rule) => `  - ${rule}`).join("\n")}`
		: "";
	const exampleRoles = getNarrativeRoleSet(visualStyle, 5, isVlog)
		.map((role) => normalizeNarrativeRole(role))
		.join(" -> ");

	const tutorialNote = visualStyle === "tutorial" && !isVlog
		? `\n- TUTORIAL ARC: End-result first — the hook shows the finished product, not the ingredients. Steps are sequential and each must carry one concrete technique the viewer can replicate (knowledgeBeat required). The critical moment is the hardest or most surprising step — the one most people get wrong. Camera stays fixed at workspace level throughout; close-ups only during the critical moment. The performer's personality (funny, absurd, unexpected) lives in the narration and visible behavior, not in skipping steps — all steps must be shown.`
		: "";

	const knowledgeFormats = ["historical", "science", "documentary", "what_if"] as CanonicalVisualStyle[];
	const knowledgeNote = !isVlog && knowledgeFormats.includes(visualStyle)
		? `\n- KNOWLEDGE ARC: Consequence-first — open with the most counterintuitive/extreme outcome to create immediate stakes. Position 2 is always an iconic visual anchor (artifact, phenomenon, human face) that makes the story tangible before explaining mechanism. Middle scenes build the causal chain. Climax connects to the viewer's world today — not just history/theory, but what it means right now.`
		: "";

	const vlogMontageNote = isVlog
		? `\n- VLOG MONTAGE LOGIC: roles describe TYPES OF MOMENT from the full experience, not causal steps. Arc order: visual shock → iconic element (own scene) → tension/proof → human anchor → education/object → unexpected → decision → SCALE CLIMAX → CTA. Each role:\n  - "Scroll-Stop Hook" = the contrast or tension visible in the first frame stops the scroll before a word. The image IS the hook. Narration at 2–3s names the stakes only — no intro.\n  - "Iconic Signal Encounter" = a dedicated full scene where the creator comes face-to-face with THE defining element of the context — the iconic figure, object, or situation that represents the whole experience. Most shareable image of the video. Own scene, own duration. NOT background detail.\n  - "Peak Tension Moment" = reveals WHY this moment or place is specifically significant — one concrete fact the viewer didn't have yet. NOT atmosphere alone.\n  - "Human Friction Beat" = a live encounter that creates emotional investment. The human stakes become real and personal here. Emotion before education.\n  - "Iconic Object Reveal" = a specific prop, ingredient, document, or detail gets a close-up that makes the experience concrete and tangible. The knowledge/education beat — only after emotional investment is built.\n  - "Unexpected Discovery" = the creator notices something that reframes what the viewer assumed about this place or situation.\n  - "Decision or Escape Beat" = the creator makes a choice or takes action with visible consequences — drives viewer engagement.\n  - "Scale Reveal Climax" = the WIDEST shot of the video revealing the full scope of the situation — the feast, the panorama, the crowd, the consequence, the extent. Maximum impact, second-to-last scene. What this context looks like at full scale.\n  - "Direct Address Payoff" = derives from viralAngle. For creator-series: "which [X] next?" builds the series.`
		: "";

	return `NARRATIVE ROLE CONTRACT:
- Every scene has a compact narrativeRole that describes what the beat does for this specific video, not a fixed backend style category.
- Prefer role names generated from the brief, storyboard, and productionProfile rules. Use the format-specific baseline order below only when the model has no stronger brief-specific structure: ${exampleRoles}.
- Narration must perform the role, not merely describe the image; each line should reveal, explain, escalate, reframe, or pay off something.
- If a user storyboard provides narrativeRole, treat it as locked unless the user explicitly edits it.${vlogMontageNote}${tutorialNote}${knowledgeNote}
${rulesText}`;
}
