import { normalizeNarrativeRole } from "@framly/shared";
import type { CanonicalVisualStyle } from "./index";

export type NarrativeRoleFamily =
	| "knowledge"
	| "documentary"
	| "transformation"
	| "speculative"
	| "embodied"
	| "atmospheric"
	| "evidence"
	| "memory"
	| "interview"
	| "editorial"
	| "generic";

const GENERIC_ROLE_SETS: Record<number, string[]> = {
	1: ["Single decisive beat"],
	2: ["Hook", "Payoff"],
	3: ["Hook", "Development", "Payoff"],
	4: ["Hook", "Setup", "Escalation", "Payoff"],
	5: ["Hook", "Setup", "Escalation", "Climax", "Payoff"],
	6: ["Hook", "Setup", "Escalation 1", "Escalation 2", "Climax", "Payoff"],
	7: ["Hook", "Setup", "Escalation 1", "Escalation 2", "Escalation 3", "Climax", "Payoff"],
};

const KNOWLEDGE_ROLE_SETS: Record<number, string[]> = {
	1: ["Hook fact"],
	2: ["Hook fact", "Takeaway"],
	3: ["Hook fact", "Cause mechanism", "Takeaway"],
	4: ["Hook fact", "Cause mechanism", "Consequence", "Takeaway"],
	5: ["Hook fact", "Cause mechanism", "Proof detail", "Consequence", "Takeaway"],
	6: ["Hook fact", "Cause mechanism", "Proof detail 1", "Proof detail 2", "Consequence", "Takeaway"],
	7: ["Hook fact", "Cause mechanism", "Proof detail 1", "Proof detail 2", "Escalation", "Consequence", "Takeaway"],
};

const DOCUMENTARY_ROLE_SETS: Record<number, string[]> = {
	1: ["Specific subject"],
	2: ["Specific subject", "Payoff"],
	3: ["Specific subject", "Process", "Payoff"],
	4: ["Specific subject", "Process", "Proof detail", "Payoff"],
	5: ["Specific subject", "Process", "Proof detail", "Human detail", "Payoff"],
	6: ["Specific subject", "Process", "Proof detail 1", "Proof detail 2", "Human detail", "Payoff"],
	7: ["Specific subject", "Process 1", "Process 2", "Proof detail 1", "Proof detail 2", "Human detail", "Payoff"],
};

const TRANSFORMATION_ROLE_SETS: Record<number, string[]> = {
	1: ["Final reveal"],
	2: ["Before state", "After contrast"],
	3: ["Before state", "Intervention", "After contrast"],
	4: ["Before state", "Intervention", "Progress", "After contrast"],
	5: ["Before state", "Intervention", "Progress", "Reveal", "Satisfaction"],
	6: ["Before state", "Intervention", "Progress 1", "Progress 2", "Reveal", "Satisfaction"],
	7: ["Before state", "Assessment", "Intervention", "Progress 1", "Progress 2", "Reveal", "Satisfaction"],
};

const SPECULATIVE_ROLE_SETS: Record<number, string[]> = {
	1: ["Premise with stakes"],
	2: ["Set up stakes", "Twist punchline payoff"],
	3: ["Set up stakes", "Unexpected hook", "Twist punchline payoff"],
	4: ["Set up stakes", "Unexpected hook", "Explanation escalation", "Twist punchline aftertaste"],
	5: ["Set up stakes", "Unexpected hook", "Explanation escalation", "Twist punchline", "CTA aftertaste"],
	6: ["Set up stakes", "Unexpected hook", "Explanation", "Escalation", "Twist punchline", "CTA aftertaste"],
	7: ["Set up stakes", "Unexpected hook", "Explanation", "Escalation 1", "Escalation 2", "Twist punchline", "CTA aftertaste"],
};

const EMBODIED_ROLE_SETS: Record<number, string[]> = {
	1: ["Initial sensation"],
	2: ["Initial sensation", "Consequence"],
	3: ["Initial sensation", "Escalation", "Consequence"],
	4: ["Initial sensation", "Escalation", "Pressure mechanism", "Consequence"],
	5: ["Initial sensation", "Escalation", "Pressure mechanism", "Breaking point", "Consequence"],
	6: ["Initial sensation", "Escalation 1", "Escalation 2", "Pressure mechanism", "Breaking point", "Consequence"],
	7: ["Initial sensation", "Escalation 1", "Escalation 2", "Pressure mechanism", "Breaking point", "Aftershock", "Consequence"],
};

const ATMOSPHERIC_ROLE_SETS: Record<number, string[]> = {
	1: ["Single striking atmosphere"],
	2: ["Entrance", "Afterglow"],
	3: ["Entrance", "Deepening", "Lingering release"],
	4: ["Entrance", "Exploration", "Distortion", "Lingering release"],
	5: ["Entrance", "Exploration", "Deepening", "Distortion", "Lingering release"],
	6: ["Entrance", "Exploration", "Deepening 1", "Deepening 2", "Distortion", "Lingering release"],
	7: ["Entrance", "Exploration", "Deepening 1", "Deepening 2", "Deepening 3", "Distortion", "Lingering release"],
};

const EVIDENCE_ROLE_SETS: Record<number, string[]> = {
	1: ["Source anomaly"],
	2: ["Source context", "Final dread"],
	3: ["Source context", "Anomaly", "Final dread"],
	4: ["Source context", "Anomaly", "Evidence", "Final dread"],
	5: ["Source context", "Anomaly", "Evidence", "Escalation", "Final dread"],
	6: ["Source context", "Anomaly", "Evidence 1", "Evidence 2", "Escalation", "Final dread"],
	7: ["Source context", "Anomaly", "Evidence 1", "Evidence 2", "Escalation 1", "Escalation 2", "Final dread"],
};

const MEMORY_ROLE_SETS: Record<number, string[]> = {
	1: ["Memory flash"],
	2: ["Memory setup", "Aftertaste"],
	3: ["Memory setup", "Candid detail", "Aftertaste"],
	4: ["Memory setup", "Candid detail", "Emotional shift", "Aftertaste"],
	5: ["Memory setup", "Candid detail", "Emotional shift", "Lost moment", "Aftertaste"],
	6: ["Memory setup", "Candid detail 1", "Candid detail 2", "Emotional shift", "Lost moment", "Aftertaste"],
	7: ["Memory setup", "Candid detail 1", "Candid detail 2", "Emotional shift 1", "Emotional shift 2", "Lost moment", "Aftertaste"],
};

const INTERVIEW_ROLE_SETS: Record<number, string[]> = {
	1: ["Core lesson"],
	2: ["Hook quote", "Core lesson"],
	3: ["Hook quote", "Life context", "Core lesson"],
	4: ["Hook quote", "Life context", "Turning point", "Core lesson"],
	5: ["Hook quote", "Life context", "Turning point", "Hard truth", "Core lesson"],
	6: ["Hook quote", "Life context", "Turning point", "Hard truth", "Practical advice", "Core lesson"],
	7: ["Hook quote", "Life context", "Turning point", "Hard truth", "Practical advice", "Emotional reveal", "Core lesson"],
};

const EDITORIAL_ROLE_SETS: Record<number, string[]> = {
	1: ["Hero frame"],
	2: ["Subject setup", "Hero frame"],
	3: ["Subject setup", "Texture detail", "Hero frame"],
	4: ["Subject setup", "Texture detail", "Styling shift", "Hero frame"],
	5: ["Subject setup", "Texture detail", "Styling shift", "Hero frame", "Final impression"],
	6: ["Subject setup", "Texture detail 1", "Texture detail 2", "Styling shift", "Hero frame", "Final impression"],
	7: ["Subject setup", "Texture detail 1", "Texture detail 2", "Styling shift 1", "Styling shift 2", "Hero frame", "Final impression"],
};

function buildExpandedRoleSet(baseRoles: string[], count: number): string[] {
	if (baseRoles.length >= count) {
		return baseRoles.slice(0, count);
	}

	if (baseRoles.length <= 2) {
		return [
			...baseRoles,
			...Array.from({ length: count - baseRoles.length }, () => baseRoles.at(-1) ?? "Payoff"),
		];
	}

	const tailSize = baseRoles.length >= 4 ? 2 : 1;
	const head = baseRoles.slice(0, -tailSize);
	const tail = baseRoles.slice(-tailSize);
	const insertionCount = count - baseRoles.length;
	const expansionSeed =
		[...head]
			.reverse()
			.find((role: string) =>
				/(detail|progress|escalation|shift|deepening|evidence|process|advice|reveal)/i.test(
					role,
				),
			)
			?? head.at(-1)
			?? "Development";
	const expansionBase = expansionSeed.replace(/\s+\d+$/u, "");
	const expandedMiddle = Array.from({ length: insertionCount }, (_, index) => {
		const number = index + 1;
		return `${expansionBase} ${number}`;
	});

	return [...head, ...expandedMiddle, ...tail];
}

function normalizeRoleSet(roleSet: Record<number, string[]>, count: number): string[] {
	if (roleSet[count]) return roleSet[count];

	const largestDefinedCount = Math.max(...Object.keys(roleSet).map(Number));
	const fallbackRoles =
		roleSet[largestDefinedCount] ??
		roleSet[5] ??
		GENERIC_ROLE_SETS[largestDefinedCount] ??
		GENERIC_ROLE_SETS[5] ??
		["Hook", "Payoff"];

	return buildExpandedRoleSet(fallbackRoles, count);
}

export function getNarrativeRoleFamily(
	visualStyle: CanonicalVisualStyle,
): NarrativeRoleFamily {
	switch (visualStyle) {
		case "historical":
		case "science":
			return "knowledge";
		case "documentary":
			return "documentary";
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return "transformation";
		case "what_if":
		case "mashup":
		case "absurd":
			return "speculative";
		case "body":
		case "mental":
		case "pov":
			return "embodied";
		case "analog_horror":
		case "archive_vhs":
			return "evidence";
		case "disposable_film":
			return "memory";
		case "street_interview":
			return "interview";
		case "editorial":
			return "editorial";
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "ps2":
			return "atmospheric";
		default:
			return "generic";
	}
}

export function getNarrativeRoleSet(
	visualStyle: CanonicalVisualStyle,
	count: number,
): string[] {
	switch (getNarrativeRoleFamily(visualStyle)) {
		case "knowledge":
			return normalizeRoleSet(KNOWLEDGE_ROLE_SETS, count);
		case "documentary":
			return normalizeRoleSet(DOCUMENTARY_ROLE_SETS, count);
		case "transformation":
			return normalizeRoleSet(TRANSFORMATION_ROLE_SETS, count);
		case "speculative":
			return normalizeRoleSet(SPECULATIVE_ROLE_SETS, count);
		case "embodied":
			return normalizeRoleSet(EMBODIED_ROLE_SETS, count);
		case "evidence":
			return normalizeRoleSet(EVIDENCE_ROLE_SETS, count);
		case "memory":
			return normalizeRoleSet(MEMORY_ROLE_SETS, count);
		case "interview":
			return normalizeRoleSet(INTERVIEW_ROLE_SETS, count);
		case "editorial":
			return normalizeRoleSet(EDITORIAL_ROLE_SETS, count);
		case "atmospheric":
			return normalizeRoleSet(ATMOSPHERIC_ROLE_SETS, count);
		default:
			return normalizeRoleSet(GENERIC_ROLE_SETS, count);
	}
}

export function buildNarrativeRoleInstruction(
	visualStyle: CanonicalVisualStyle,
): string {
	const family = getNarrativeRoleFamily(visualStyle);
	const roles = getNarrativeRoleSet(visualStyle, 5)
		.map((role) => `${normalizeNarrativeRole(role)} = ${describeNarrativeRole(role)}`)
		.join("\n- ");
	const examples = getNarrativeRoleExamples(family)
		.map((example) => `${example.role}: ${example.pattern}`)
		.join("\n- ");

	return `NARRATIVE ROLE CONTRACT (${family}):
- Every scene has a narrativeRole. Storyboard, narration, and media prompts must preserve it.
- Narration must perform the role, not merely describe the image. A line like "a guide points at the crowd" is only visual description; it must also explain what this changes, reveals, or implies.
- For the common 5-scene version of this type, roles mean:
- ${roles}
- Generic narration patterns for this family:
- ${examples}
- If the video has fewer or more than 5 scenes, preserve the same order by merging or stretching beats without swapping them.
- If a user storyboard provides narrativeRole, treat it as locked unless the user explicitly edits it.`;
}

function getNarrativeRoleExamples(
	family: NarrativeRoleFamily,
): Array<{ role: string; pattern: string }> {
	switch (family) {
		case "knowledge":
			return [
				{
					role: "hook_fact",
					pattern:
						'"The strange part is not [visible fact]. It is that [hidden rule] starts here."',
				},
				{
					role: "cause_mechanism",
					pattern:
						'"This happens because [cause] forces [effect], turning [normal state] into [new state]."',
				},
				{
					role: "takeaway",
					pattern:
						'"So the real lesson is simple: when [condition] changes, [consequence] follows."',
				},
			];
		case "documentary":
			return [
				{
					role: "specific_subject",
					pattern:
						'"At first, this looks like [ordinary subject]. Up close, it is really about [specific tension]."',
				},
				{
					role: "proof_detail",
					pattern:
						'"The proof is not the whole scene. It is the small detail that shows [what changed]."',
				},
				{
					role: "human_detail",
					pattern:
						'"Nobody explains it directly. The gesture shows how [situation] has become normal."',
				},
			];
		case "transformation":
			return [
				{
					role: "before_state",
					pattern:
						'"Before anything changes, the problem is already visible: [specific flaw] makes [goal] impossible."',
				},
				{
					role: "progress",
					pattern:
						'"Now the change is measurable: [old detail] gives way to [new detail]."',
				},
				{
					role: "satisfaction",
					pattern:
						'"The payoff is not that it looks finished. It is that [specific problem] no longer controls the scene."',
				},
			];
		case "speculative":
			return [
				{
					role: "set_up_stakes",
					pattern:
						'"In this version of the world, [rule] is normal, and that changes [everyday consequence]."',
				},
				{
					role: "unexpected_hook",
					pattern:
						'"The impossible part is treated like routine: [ordinary action] now means [strange implication]."',
				},
				{
					role: "twist_punchline",
					pattern:
						'"The reveal is not [expected label]. It is [new label], which makes the whole scene worse/funnier."',
				},
			];
		case "embodied":
			return [
				{
					role: "initial_sensation",
					pattern:
						'"It starts as [small sensation], easy to ignore, until [body/perception] reacts first."',
				},
				{
					role: "pressure_mechanism",
					pattern:
						'"The pressure builds because [cause] keeps repeating, and the body has nowhere to put it."',
				},
				{
					role: "consequence",
					pattern:
						'"By the end, [external action] is less important than what [inner state] has done to the person."',
				},
			];
		case "atmospheric":
			return [
				{
					role: "entrance",
					pattern:
						'"The scene invites us in through one concrete detail: [detail] feels almost normal."',
				},
				{
					role: "distortion",
					pattern:
						'"Then the rule bends: [familiar element] behaves as if [wrong logic] were true."',
				},
				{
					role: "lingering_release",
					pattern:
						'"Nothing explains itself. The last image leaves [feeling/question] hanging in the space."',
				},
			];
		case "evidence":
			return [
				{
					role: "source_context",
					pattern:
						'"The source seems ordinary: [recording/archive/frame]. That is why the first wrong detail matters."',
				},
				{
					role: "evidence",
					pattern:
						'"One clue could be dismissed. This second detail proves [threat/anomaly] is following a rule."',
				},
				{
					role: "final_dread",
					pattern:
						'"The ending does not solve it. It confirms [unresolved implication] was already present."',
				},
			];
		case "memory":
			return [
				{
					role: "memory_setup",
					pattern:
						'"The memory begins with [ordinary detail], before anyone knows it will become important."',
				},
				{
					role: "emotional_shift",
					pattern:
						'"The feeling changes when [small action] turns [comfort/routine] into [loss/distance]."',
				},
				{
					role: "aftertaste",
					pattern:
						'"What remains is not the event, but the tiny detail that proves [something] is gone."',
				},
				];
		case "interview":
			return [
				{
					role: "hook_quote",
					pattern:
						'"[First-person raw spoken lesson from the interviewee]."',
				},
				{
					role: "turning_point",
					pattern:
						'"Then [specific life event] happened to me, and [old belief] stopped working."',
				},
				{
					role: "core_lesson",
					pattern:
						'"So now I tell people: [plain advice], because [specific consequence]."',
				},
			];
		case "editorial":
			return [
				{
					role: "subject_setup",
					pattern:
						'"The subject is defined by [shape/material/attitude], not by a generic label."',
				},
				{
					role: "texture_detail",
					pattern:
						'"The close detail matters because [texture/color/gesture] tells us how this should feel."',
				},
				{
					role: "final_impression",
					pattern:
						'"The final frame leaves one clear impression: [quality] without needing to explain it."',
				},
			];
		default:
			return [
				{
					role: "hook",
					pattern:
						'"The scene opens on [specific detail], but the reason to care is [tension/question]."',
				},
				{
					role: "development",
					pattern:
						'"This beat adds [new information], so the scene is not just another view of the same idea."',
				},
				{
					role: "payoff",
					pattern:
						'"The final beat lands when [detail] reveals what the whole sequence was building toward."',
				},
			];
	}
}

function describeNarrativeRole(role: string): string {
	const normalized = normalizeNarrativeRole(role).replace(/_\d+$/, "");
	switch (normalized) {
		case "hook_fact":
			return "state the surprising fact, claim, or concrete problem immediately";
		case "cause_mechanism":
		case "pressure_mechanism":
			return "explain the cause, rule, or mechanism driving the scene";
		case "proof_detail":
			return "show concrete proof, evidence, or a specific example";
		case "consequence":
			return "show what changes because of the previous beat";
		case "takeaway":
			return "land the useful conclusion or memorable lesson";
		case "specific_subject":
			return "make the exact documented subject clear and worth watching";
		case "process":
			return "show the real process, task, or observable sequence";
		case "human_detail":
			return "add the human gesture, behavior, or emotional detail that makes it stick";
		case "before_state":
			return "establish the starting state so the change can matter";
		case "intervention":
			return "show the first concrete action that changes the state";
		case "progress":
			return "make the transformation visibly advance";
		case "reveal":
		case "hero_frame":
			return "land the strongest visual result clearly";
		case "satisfaction":
		case "final_impression":
			return "leave the final satisfying impression, not just the result";
		case "set_up_stakes":
			return "state the world rule and why it matters";
		case "unexpected_hook":
			return "show the strangely normal action that makes the premise watchable";
		case "explanation_escalation":
			return "expose the system, rule, cause, or consequence behind the action";
		case "twist_punchline":
			return "create a reframe, contradiction, irony, or concrete reveal";
		case "cta_aftertaste":
			return "leave a final thought, unease, question, or open loop";
		case "initial_sensation":
			return "place the viewer inside the first physical or emotional signal";
		case "escalation":
			return "make the pressure stronger without resetting the premise";
		case "breaking_point":
			return "land the peak moment where the experience changes state";
		case "aftershock":
		case "aftertaste":
		case "lingering_release":
			return "leave the residual feeling or unanswered echo";
		case "source_context":
			return "establish the recording, archive, source, or observed frame";
		case "anomaly":
		case "source_anomaly":
			return "introduce the first specific wrong detail";
		case "evidence":
			return "make the anomaly harder to dismiss with concrete evidence";
		case "final_dread":
			return "land the unresolved threat or disturbing implication";
		case "memory_setup":
			return "place the viewer inside the memory, time, person, or occasion";
		case "candid_detail":
			return "show the spontaneous detail that makes the memory feel real";
		case "emotional_shift":
			return "show the moment the feeling changes";
		case "lost_moment":
			return "make clear what is gone, ending, or unrecoverable";
		case "hook_quote":
			return "open with the most arresting spoken line";
		case "life_context":
			return "ground the interview in one concrete life detail";
		case "turning_point":
			return "name the moment that changed the speaker's view";
		case "hard_truth":
			return "state the uncomfortable realization clearly";
		case "practical_advice":
			return "turn the story into advice someone can use";
		case "core_lesson":
			return "land the main lesson in plain spoken language";
		case "entrance":
			return "open the viewer into the space or mood with one concrete detail";
		case "exploration":
			return "move deeper through the same space or atmosphere";
		case "deepening":
			return "intensify the mood with a new concrete detail";
		case "distortion":
			return "show the rule, space, or feeling bending";
		default:
			return "advance the short-form arc with a concrete new beat";
	}
}
