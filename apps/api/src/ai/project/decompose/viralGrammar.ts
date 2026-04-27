import type { ProjectLanguage } from "@framly/shared";
import type { CanonicalVisualStyle } from "./index";

type ViralGrammarFamily =
	| "knowledge"
	| "transformation"
	| "speculative"
	| "absurd"
	| "interview"
	| "atmospheric"
	| "evidence"
	| "generic";

interface ViralGrammar {
	family: ViralGrammarFamily;
	name: string;
	storyArc: string[];
	narrationRules: string[];
	mediaRules: string[];
	qualityRules: string[];
}

interface SceneQualityInput {
	order?: number;
	duration?: number;
	narration?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	transitionType?: string | null;
	sceneKeyword?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
	sceneSignals?: Record<string, string | null> | null;
}

const VIRAL_GRAMMARS: Record<ViralGrammarFamily, ViralGrammar> = {
	knowledge: {
		family: "knowledge",
		name: "short-form explainer",
		storyArc: [
			"hook with the most surprising visible fact",
			"mechanism that explains why it happens",
			"proof detail the viewer can point to",
			"consequence or takeaway that makes it memorable",
		],
		narrationRules: [
			"Each line must teach one concrete thing, not label the image.",
			"Prefer cause/effect language: because, therefore, this changes.",
		],
		mediaRules: [
			"Show the mechanism, proof, or consequence in-frame.",
			"Keep props, diagrams, labels, and environment readable on mobile.",
		],
		qualityRules: [
			"The hook must create a question.",
			"Every middle beat must answer a different why/how/what-next.",
			"The ending must leave a reusable takeaway.",
		],
	},
	transformation: {
		family: "transformation",
		name: "before/process/reveal",
		storyArc: [
			"clear before state with the problem visible",
			"first intervention that changes the state",
			"satisfying progress detail",
			"final reveal with the contrast unmistakable",
		],
		narrationRules: [
			"Name what visibly changes between states.",
			"Do not skip the process; the satisfaction comes from watching the change happen.",
		],
		mediaRules: [
			"Keep the same subject/location identity across scenes.",
			"Use matched framing or repeated anchors when contrast matters.",
		],
		qualityRules: [
			"The before state must make the reveal worth watching.",
			"At least one middle scene must show process, not only another result.",
			"The final scene must be stronger than the previous progress beat.",
		],
	},
	speculative: {
		family: "speculative",
		name: "impossible rule with consequences",
		storyArc: [
			"state or show the impossible rule immediately",
			"make the rule affect ordinary behavior",
			"escalate through a visible consequence of the same rule",
			"land a twist, contradiction, or social punchline",
		],
		narrationRules: [
			"Treat the impossible premise as normal reality.",
			"Each scene must expose a new consequence of the same rule, not switch premises.",
		],
		mediaRules: [
			"Show the impossible idea inside a believable everyday world.",
			"Keep the altered rule legible through objects, behavior, signs, status, or blocking.",
		],
		qualityRules: [
			"The first scene must make the rule understandable in under 0.5s.",
			"Middle scenes must escalate consequences rather than repeat the setup.",
			"The payoff must reframe the premise.",
		],
	},
	absurd: {
		family: "absurd",
		name: "deadpan absurd escalation",
		storyArc: [
			"hook: impossible contrast visible in one frame",
			"attempt 1: simple absurd action fails clearly",
			"attempt 2: more elaborate action fails more visibly",
			"attempt 3: over-engineered escalation changes the environment",
			"final boss/reveal/payoff that is larger, cleaner, and funnier than the attempts",
		],
		narrationRules: [
			"Use deadpan social logic: the joke should feel bureaucratically normal inside the absurd world.",
			"Every attempt needs a visible setup and a flat result, not just a prop appearing.",
			"The final beat must be a punchline or reframe, not a generic victory caption.",
		],
		mediaRules: [
			"Keep the camera believable and mostly observational; the absurdity happens inside the frame.",
			"Make the contrast instantly readable: normal human behavior versus impossible or ridiculous object/status.",
			"Escalate by making the action more committed, not by adding random props.",
		],
		qualityRules: [
			"The hook must show the ridiculous contrast before any explanation.",
			"No two attempts may have the same comic mechanism.",
			"The payoff must visibly outsize or overturn every previous attempt.",
		],
	},
	interview: {
		family: "interview",
		name: "street-interview retention arc",
		storyArc: [
			"raw hook quote",
			"specific life or context detail",
			"turning point",
			"hard truth or practical lesson",
			"memorable final line",
		],
		narrationRules: [
			"Keep the voice first-person and spoken, not narrated from outside.",
			"Every line should sound like a real person giving a compact anecdote.",
		],
		mediaRules: [
			"Stay locked in the same calm daytime street-interview visual grammar.",
			"Do not reenact the story; let speech carry the incident.",
		],
		qualityRules: [
			"The first line must be quotable.",
			"The middle must add a concrete anecdote detail.",
			"The ending must sound shareable as advice, shock, or irony.",
		],
	},
	atmospheric: {
		family: "atmospheric",
		name: "mood loop with one anomaly",
		storyArc: [
			"entrance into a specific place or mood",
			"one familiar detail becomes slightly wrong",
			"the wrongness deepens without overexplaining",
			"the last frame leaves an unresolved aftertaste",
		],
		narrationRules: [
			"Do not overexplain the anomaly.",
			"Use concrete sensory details instead of abstract mood labels.",
		],
		mediaRules: [
			"Keep place continuity strong; unease comes from changes inside the same world.",
			"Prefer one clear anomaly over busy surreal clutter.",
		],
		qualityRules: [
			"The anomaly must be visible, not only implied.",
			"The final beat must linger rather than resolve everything.",
		],
	},
	evidence: {
		family: "evidence",
		name: "found evidence escalation",
		storyArc: [
			"ordinary source context",
			"first anomaly",
			"second proof that makes coincidence impossible",
			"final dread or unresolved implication",
		],
		narrationRules: [
			"Write like the viewer is examining evidence.",
			"Make each clue more specific than the previous one.",
		],
		mediaRules: [
			"Use timestamps, monitors, tapes, documents, reflections, or damaged evidence only when they clarify the clue.",
			"Keep the threat implied through proof, not spectacle.",
		],
		qualityRules: [
			"Every scene must add a new clue.",
			"The final scene must confirm a pattern, not just show more darkness.",
		],
	},
	generic: {
		family: "generic",
		name: "generic viral short",
		storyArc: [
			"immediate visual hook",
			"one clear development",
			"escalation or complication",
			"payoff that changes how the viewer reads the premise",
		],
		narrationRules: [
			"Every scene must add new information.",
			"Do not narrate what the viewer can already see unless it creates irony or stakes.",
		],
		mediaRules: [
			"One dominant readable subject per scene.",
			"Keep motion simple, concrete, and visible on mobile.",
		],
		qualityRules: [
			"The opening must be legible without context.",
			"The ending must be a payoff, not just the final event.",
		],
	},
};

function getGrammarFamily(style: CanonicalVisualStyle): ViralGrammarFamily {
	switch (style) {
		case "historical":
		case "science":
		case "documentary":
			return "knowledge";
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return "transformation";
		case "what_if":
		case "mashup":
			return "speculative";
		case "absurd":
			return "absurd";
		case "street_interview":
			return "interview";
		case "analog_horror":
		case "archive_vhs":
			return "evidence";
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "ps2":
		case "disposable_film":
			return "atmospheric";
		default:
			return "generic";
	}
}

export function getViralGrammar(style: CanonicalVisualStyle): ViralGrammar {
	return VIRAL_GRAMMARS[getGrammarFamily(style)] ?? VIRAL_GRAMMARS.generic;
}

function formatLines(lines: string[]): string {
	return lines.map((line) => `- ${line}`).join("\n");
}

export function buildViralStoryboardInstruction(
	style: CanonicalVisualStyle,
): string {
	const grammar = getViralGrammar(style);
	return `VIRAL FORMAT CONTRACT (${grammar.name}):
Story arc:
${formatLines(grammar.storyArc)}
Narration contract:
${formatLines(grammar.narrationRules)}
Quality contract:
${formatLines(grammar.qualityRules)}
Use this as a generic category grammar. The user's prompt fills the slots; do not copy this wording into the output.`;
}

export function buildViralMediaPromptInstruction(
	style: CanonicalVisualStyle,
): string {
	const grammar = getViralGrammar(style);
	return `VIRAL MEDIA CONTRACT (${grammar.name}):
${formatLines(grammar.mediaRules)}
Provider prompts may include dense continuity and character identity, but the first clause must still describe the scene action. Character identity supports the beat; it must not replace the beat.`;
}

export function buildViralQualityInstruction(
	style: CanonicalVisualStyle,
): string {
	const grammar = getViralGrammar(style);
	return `VIRAL QUALITY CHECK (${grammar.name}):
${formatLines(grammar.qualityRules)}
If a scene violates the contract, repair the scene content rather than adding generic adjectives.`;
}

function normalizeText(value: string | null | undefined): string {
	return (value ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[’']/g, " ")
		.replace(/[^a-z0-9]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function countMatches(text: string, patterns: RegExp[]): number {
	return patterns.reduce((count, pattern) => {
		const matches = text.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`));
		return count + (matches?.length ?? 0);
	}, 0);
}

function hasAny(text: string, terms: string[]): boolean {
	return terms.some((term) => text.includes(term));
}

export function getViralSceneQualityWarnings(params: {
	scene: SceneQualityInput;
	index: number;
	sceneCount: number;
	visualStyle: CanonicalVisualStyle;
	language: ProjectLanguage;
}): string[] {
	const { scene, index, sceneCount, visualStyle, language } = params;
	const grammar = getViralGrammar(visualStyle);
	const warnings: string[] = [];
	const narration = normalizeText(scene.narration);
	const imagePrompt = normalizeText(scene.imagePrompt);
	const videoPrompt = normalizeText(scene.videoPrompt);
	const visualText = normalizeText(
		[
			scene.sceneKeyword,
			scene.visualSubject,
			scene.discoveryPoint,
			scene.motionBeat,
			scene.locationAnchor,
		]
			.filter(Boolean)
			.join(" "),
	);
	const allPromptText = `${imagePrompt} ${videoPrompt}`.trim();

	// atmospheric/evidence hooks are place-entrance or found-evidence — not contrast-premise hooks
	if (index === 0 && grammar.family !== "atmospheric" && grammar.family !== "evidence") {
		const hookTerms = [
			"face",
			"contrast",
			"impossible",
			"absurd",
			"unexpected",
			"reveal",
			"rule",
			"before",
			"problem",
			"anomaly",
			"quote",
			"question",
			"versus",
			"vs",
			"gap",
			"face off",
			"out of place",
			// sensory/POV/adventure hooks (dive, explore, climb, etc.)
			"deep",
			"narrow",
			"vast",
			"dark",
			"silent",
			"empty",
			"alone",
			"edge",
			"cliff",
			"below",
			"above",
			"surface",
			"descent",
			"underwater",
			"passage",
			"shadow",
			"glow",
			"beam",
			"massive",
			"enormous",
			"distant",
			"first",
			"last",
			"only",
			// French
			"contraste",
			"absurde",
			"revele",
			"profond",
			"etroit",
			"vaste",
			"sombre",
			"seul",
			"bord",
			"dessous",
			"dessus",
			"surface",
			"passage",
		];
		if (!hasAny(`${narration} ${visualText} ${allPromptText}`, hookTerms)) {
			warnings.push("viral_hook_weak");
		}
	}

	if (index > 0 && index < sceneCount - 2) {
		const changeTerms = [
			"fail",
			"fails",
			"change",
			"changes",
			"progress",
			"reveal",
			"reveals",
			"attempt",
			"consequence",
			"proof",
			"turning",
			"escalate",
			"stuck",
			"collapses",
			"reacts",
			"unmoved",
			"still",
			"ignores",
			"grabs",
			"shrugs",
			"unaffected",
			"alarm",
			"siren",
			"flicker",
			"plan",
			"huddle",
			"sketches",
			"diagram",
			"remove",
			"removing",
			"open",
			"opening",
			"fixing",
			"install",
			"installed",
			"organized",
			"arranged",
			"light increases",
			"clear surface",
			"crash",
			"crashes",
			"unfazed",
			"suspicion",
			"self monitoring",
			// claustrophobic / spatial escalation (POV cave, narrow passage)
			"narrows",
			"narrowing",
			"tighter",
			"tightest",
			"squeeze",
			"squeezing",
			"contorts",
			"contorted",
			"wedged",
			"scrapes",
			"scraping",
			"pinned",
			"constricts",
			"barely",
			// French spatial escalation
			"retrecit",
			"coince",
			"bloque",
			"serre",
			"glisse",
			"frole",
			"racle",
			"etroitesse",
			"echec",
			"echoue",
			"rate",
			"change",
			"revele",
			"tentative",
			"consequence",
			"preuve",
			"reagit",
			"reste",
		];
		if (!hasAny(`${narration} ${visualText}`, changeTerms)) {
			warnings.push("viral_middle_no_new_turn");
		}
	}

	if (index === sceneCount - 1) {
		const payoffTerms = [
			"payoff",
			"final",
			"reveal",
			"twist",
			"wins",
			"victory",
			"defeated",
			"aftertaste",
			"lesson",
			"takeaway",
			"wink",
			"question",
			"now",
			"selfie",
			"reigns",
			"leaves",
			"slips away",
			"final",
			"victoire",
			"revelation",
			"twist",
			"lecon",
			"clin",
			"maintenant",
			"coffee",
			"no obstacles",
			"relief",
			"satisfied",
			"soulagement",
			"impossible",
			"leaving",
			"leaves",
		];
		if (!hasAny(`${narration} ${visualText} ${allPromptText}`, payoffTerms)) {
			warnings.push("viral_payoff_weak");
		}
	}

	if (grammar.family === "absurd") {
		const attemptText = `${narration} ${visualText}`;
		if (
			index > 0 &&
			index < sceneCount - 3 &&
			!hasAny(attemptText, ["plan", "huddle", "diagram", "sketches"]) &&
			!hasAny(attemptText, [
				"fail",
				"fails",
				"failure",
				"no effect",
				"unmoved",
					"ignored",
					"ignores",
					"collapses",
					"grabs",
					"shrugs",
					"unaffected",
					"stays still",
					"unfazed",
					"crash",
					"crashes",
					"exhales",
					"stuck",
				"rate",
				"panne",
				"echoue",
					"rate",
					"aucun effet",
					"imperturbable",
					"ne sert",
					"ne bouge",
					"reste",
				])
		) {
			warnings.push("absurd_attempt_missing_deadpan_result");
		}
	}

	if (language === "fr") {
		const visibleEnglishTerms = [
			"hacking in progress",
			"summon ",
			"plan to beat",
			"final score",
			"game over",
			"loading",
			"winner",
		];
		if (hasAny(`${imagePrompt} ${visualText}`, visibleEnglishTerms)) {
			warnings.push("visible_text_language_mismatch");
		}
	}

	if (
		countMatches(allPromptText, [
			/\balways with\b/g,
			/\balways in\b/g,
			/\balways visible\b/g,
			/\bkeep .{0,80} in frame\b/g,
			/\bvisible recurring characters\b/g,
			/\bcharacter continuity\b/g,
		]) >= 3
	) {
		warnings.push("character_identity_overloaded");
	}

	const videoClauses = (scene.videoPrompt ?? "")
		.split(/,\s*/)
		.map((part) => part.trim())
		.filter(Boolean);
	const VIDEO_MIN_CLAUSES: Partial<Record<number, number>> = { 3: 3, 5: 4, 7: 6, 10: 8 };
	const minClauses = VIDEO_MIN_CLAUSES[scene.duration ?? 5] ?? 4;
	if (scene.videoPrompt && videoClauses.length < minClauses) {
		warnings.push("video_motion_too_thin_for_duration");
	}

	return Array.from(new Set(warnings));
}

export function describeViralWarning(warning: string): string {
	switch (warning) {
		case "viral_hook_weak":
			return "the hook is not instantly legible as a viral visual premise";
		case "viral_middle_no_new_turn":
			return "the middle beat does not add a clear new turn, consequence, failure, proof, or escalation";
		case "viral_payoff_weak":
			return "the final beat does not land as a payoff, twist, takeaway, or visual reframe";
		case "absurd_attempt_missing_deadpan_result":
			return "absurd attempt scenes need a visible setup and a flat failed result";
		case "visible_text_language_mismatch":
			return "visible on-screen text must use the project language";
		case "character_identity_overloaded":
			return "character identity cues are overpowering the scene action; keep identity dense but subordinate to the beat";
		case "video_motion_too_thin_for_duration":
			return "the video prompt does not contain enough sequential visible motion for the scene duration";
		default:
			return warning;
	}
}
