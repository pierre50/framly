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

const VLOG_ROLE_SETS: Record<number, string[]> = {
	1: ["Creator Reaction"],
	2: ["Creator Hook", "Reaction Payoff"],
	3: ["Creator Hook", "Live Encounter", "Reaction Payoff"],
	4: ["Creator Hook", "First Encounter", "Obstacle or Turn", "Reaction Payoff"],
	5: ["Creator Hook", "First Encounter", "Obstacle", "Escalation", "Reaction Payoff"],
	6: ["Creator Hook", "First Encounter", "Obstacle 1", "Obstacle 2", "Escalation", "Reaction Payoff"],
	7: ["Creator Hook", "First Encounter", "Obstacle 1", "Obstacle 2", "Escalation", "Decision Point", "Reaction Payoff"],
};

// ── Format-specific role sets ─────────────────────────────────────────────────
// Each entry maps scene count → ordered role names.
// Counts outside these entries fall back to the generic set.

const STYLE_ROLE_SETS: Partial<Record<CanonicalVisualStyle, Record<number, string[]>>> = {
	// ── Knowledge ──────────────────────────────────────────────────────────────
	historical: {
		3: ["Counterintuitive Hook", "Mechanism Reveal", "Historical Consequence"],
		4: ["Counterintuitive Hook", "Historical Context", "Mechanism Reveal", "Historical Consequence"],
		5: ["Counterintuitive Hook", "Historical Context", "Cause", "Mechanism Reveal", "Historical Consequence"],
		6: ["Counterintuitive Hook", "Historical Context", "Cause", "Mechanism Escalation", "Turning Point", "Historical Consequence"],
		7: ["Counterintuitive Hook", "Historical Context", "Cause", "Mechanism Build", "Mechanism Escalation", "Turning Point", "Historical Consequence"],
	},
	science: {
		3: ["Paradox Hook", "Mechanism Build", "Practical Consequence"],
		4: ["Paradox Hook", "Mechanism Setup", "Proof Build", "Practical Consequence"],
		5: ["Paradox Hook", "Mechanism Setup", "Proof 1", "Proof 2", "Practical Consequence"],
		6: ["Paradox Hook", "Mechanism Setup", "Proof 1", "Proof 2", "Escalation", "Practical Consequence"],
		7: ["Paradox Hook", "Mechanism Setup", "Proof 1", "Proof 2", "Proof 3", "Escalation", "Practical Consequence"],
	},
	documentary: {
		3: ["Provocative Hook", "Evidence Build", "Systemic Cause"],
		4: ["Provocative Hook", "Subject Context", "Evidence Build", "Systemic Cause"],
		5: ["Provocative Hook", "Subject Context", "Evidence 1", "Evidence 2", "Systemic Cause"],
		6: ["Provocative Hook", "Subject Context", "Evidence 1", "Evidence 2", "Turning Point", "Systemic Cause"],
		7: ["Provocative Hook", "Subject Context", "Evidence 1", "Evidence 2", "Insider Voice", "Turning Point", "Systemic Cause"],
	},

	// ── Speculative ────────────────────────────────────────────────────────────
	what_if: {
		3: ["Counterfactual Hook", "Evidence Build", "Present Reality Contrast"],
		4: ["Counterfactual Hook", "Evidence Build", "Consequence Turn", "Present Reality Contrast"],
		5: ["Counterfactual Hook", "Context Bridge", "Evidence Stack", "Consequence Turn", "Present Reality Contrast"],
		6: ["Counterfactual Hook", "Context Bridge", "Evidence 1", "Evidence 2", "Consequence Turn", "Present Reality Contrast"],
		7: ["Counterfactual Hook", "Context Bridge", "Evidence 1", "Evidence 2", "Divergence Turn", "Consequence Turn", "Present Reality Contrast"],
	},
	mashup: {
		3: ["World Collision Hook", "Impossible Encounter", "Absurd Consequence"],
		4: ["World Collision Hook", "World A Anchor", "World B Anchor", "Impossible Consequence"],
		5: ["World Collision Hook", "World A Anchor", "World B Anchor", "Clash Escalation", "Absurd Consequence"],
		6: ["World Collision Hook", "World A Anchor", "World B Anchor", "Clash 1", "Clash 2", "Absurd Consequence"],
		7: ["World Collision Hook", "World A Anchor", "World B Anchor", "Clash 1", "Clash 2", "Peak Absurdity", "Absurd Consequence"],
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
	if (isVlog) return "vlog pacing — fast-cut reactive: favor 3-5s, avoid 7-10s";
	const pacing = STYLE_PACING[visualStyle];
	return pacing
		? `${visualStyle} pacing — ${pacing.description}`
		: "default pacing — favor 5s per scene";
}

// Maps a narrative role + visual style to a suggested scene duration.
// The storyboard LLM receives this as a starting point and can override it.
export function getNarrativeRolePreferredDuration(
	narrativeRole: string,
	visualStyle: CanonicalVisualStyle,
	isVlog?: boolean,
): SceneDurationOption {
	const role = (narrativeRole ?? "").toLowerCase();
	// Vlogs are fast-cut reactive regardless of the underlying visual style.
	const stylePacing = isVlog ? { preferred: [3, 5] as SceneDurationOption[] } : STYLE_PACING[visualStyle];
	const stylePrimary = (stylePacing?.preferred[0] ?? 5) as SceneDurationOption;
	const styleSecondary = (stylePacing?.preferred[1] ?? 7) as SceneDurationOption;

	// Hook: always fast — must stop the scroll instantly
	if (role.includes("hook") || role.includes("entry") || role.includes("opening dissonance") || role.includes("opening wonder")) {
		return stylePrimary <= 5 ? (stylePrimary === 3 ? 3 : 5) : 5;
	}

	// Payoff / punchline / aftertaste: punchy landing, never drags
	if (
		role.includes("payoff") ||
		role.includes("punchline") ||
		role.includes("aftertaste") ||
		role.includes("takeaway") ||
		role.includes("consequence") ||
		role.includes("relief")
	) {
		return 5;
	}

	// Revelation / climax / twist: the money shot — medium to long
	if (
		role.includes("reveal") ||
		role.includes("revelation") ||
		role.includes("climax") ||
		role.includes("turning point") ||
		role.includes("twist") ||
		role.includes("glitch payoff") ||
		role.includes("unresolved dread") ||
		role.includes("shift or resolution")
	) {
		return styleSecondary <= 7 ? styleSecondary : (7 as SceneDurationOption);
	}

	// Escalation / peak / crisis: keeps tension tight
	if (
		role.includes("escalation") ||
		role.includes("peak") ||
		role.includes("crisis") ||
		role.includes("near-reveal")
	) {
		return stylePrimary;
	}

	// Interview / testimony / advice: needs room for spoken word
	if (
		role.includes("interview") ||
		role.includes("lesson") ||
		role.includes("advice") ||
		role.includes("voice") ||
		role.includes("testimony")
	) {
		return 7 as SceneDurationOption;
	}

	// Atmospheric / lingering / deepening: style sets the floor
	if (
		role.includes("lingering") ||
		role.includes("deepening") ||
		role.includes("distortion") ||
		role.includes("aftermath") ||
		role.includes("exploration")
	) {
		return styleSecondary >= 7 ? (7 as SceneDurationOption) : stylePrimary;
	}

	// Setup / context / development / proof / evidence: standard style rhythm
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
): string {
	const isVlog =
		briefAnalysis?.format === "vlog" ||
		briefAnalysis?.cameraMode === "phone_vlog";
	const cadence = briefAnalysis?.productionProfile.sceneCadence;
	const generatedRules = [
		...(briefAnalysis?.productionContract.storyboardRules ?? []),
		...(briefAnalysis?.productionProfile.narrationGrammar ?? []),
	]
		.map((rule) => rule.trim())
		.filter(Boolean)
		.slice(0, 10);
	const cadenceLine = cadence?.targetSceneCount
		? `- Use productionProfile.sceneCadence for scene count: targetSceneCount=${cadence.targetSceneCount}, targetSceneCountsByDuration=${JSON.stringify(cadence.targetSceneCountsByDuration)}.`
		: "";
	const rulesText = generatedRules.length
		? `\n- Story arc rules generated by briefAnalysis:\n${generatedRules.map((rule) => `  - ${rule}`).join("\n")}`
		: "";
	const exampleRoles = getNarrativeRoleSet(visualStyle, 5, isVlog)
		.map((role) => normalizeNarrativeRole(role))
		.join(" -> ");

	return `NARRATIVE ROLE CONTRACT:
- Every scene has a compact narrativeRole that describes what the beat does for this specific video, not a fixed backend style category.
- Prefer role names generated from the brief, storyboard, and productionProfile rules. Use the format-specific baseline order below only when the model has no stronger brief-specific structure: ${exampleRoles}.
- Narration must perform the role, not merely describe the image; each line should reveal, explain, escalate, reframe, or pay off something.
- If a user storyboard provides narrativeRole, treat it as locked unless the user explicitly edits it.
${cadenceLine}${rulesText}`;
}
