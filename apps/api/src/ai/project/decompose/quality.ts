import type {
	DecomposedScene,
	ProjectLanguage,
	SceneDurationOption,
} from "@framly/shared";
import { normalizeNarrativeRole } from "@framly/shared";
import type { CanonicalVisualStyle } from "./index";
import { isNarrationTooThin } from "./helpers";
import {
	normalizeSceneKeyword,
	normalizeSceneNarration,
} from "./validation";

const SPECULATIVE_ARC_ROLES = new Set([
	"setup_stakes",
	"unexpected_hook",
	"explanation_escalation",
	"twist_punchline",
	"cta_aftertaste",
]);

export interface ParsedScene {
	order?: number;
	narration?: string;
	sceneKeyword?: string;
	visualSubject?: string;
	discoveryPoint?: string;
	motionBeat?: string;
	locationAnchor?: string;
	transitionType?: string;
	sceneSignals?: Record<string, string | null>;
	shotIntent?: string;
	startingFrame?: string;
	turningPoint?: string;
	endingFrame?: string;
	cameraFeel?: string;
	dramaticFocus?: string;
	imagePrompt?: string;
	videoPrompt?: string;
	duration?: number;
	// LLM-declared character presence: [] = no characters, omitted = not specified
	characterIds?: string[];
}

export type StoryPhase = "hook" | "build" | "escalation" | "climax" | "payoff" | "cta";

export interface SceneBlueprint {
	id: string;
	order: number;
	storyboardSceneId: string | null;
	characterIds: string[];
	// true when characterIds was explicitly set by LLM or brief (even if empty)
	hasExplicitCharacterIds: boolean;
	narration: string;
	sceneKeyword: string;
	visualSubject: string | null;
	discoveryPoint: string | null;
	motionBeat: string | null;
	locationAnchor: string | null;
	transitionType: DecomposedScene["transitionType"];
	sceneSignals: Record<string, string | null> | null;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	shotIntent: string | null;
	startingFrame: string | null;
	turningPoint: string | null;
	endingFrame: string | null;
	cameraFeel: string | null;
	dramaticFocus: string | null;
	imagePrompt: string | null;
	videoPrompt: string | null;
	imagePromptReady?: boolean;
	forbidden?: string[];
	storyboardBrief?: string;
	duration: SceneDurationOption;
	storyPhase: StoryPhase;
	sceneContinuityContext: string;
	useFallbackForQuality: boolean;
}

export function hasUsableStructuredScene(
	scene: ParsedScene | undefined,
): boolean {
	if (!scene) return false;

	return Boolean(
		normalizeSceneNarration(scene.narration) &&
			(normalizeSceneKeyword(scene.sceneKeyword) ||
				normalizeSceneKeyword(scene.visualSubject) ||
				normalizeSceneKeyword(scene.discoveryPoint) ||
				normalizeSceneKeyword(scene.motionBeat) ||
				normalizeSceneKeyword(scene.locationAnchor)),
	);
}

export function getWeakSceneReasons(params: {
	scene: SceneBlueprint;
	language: ProjectLanguage;
	visualStyle?: CanonicalVisualStyle;
	sceneIndex?: number;
	sceneCount?: number;
}): string[] {
	const reasons: string[] = [];
	if (params.scene.useFallbackForQuality) {
		reasons.push(
			"the structured fields were too vague, too generic, or missing concrete scene detail",
		);
	}
	if (
		isNarrationTooThin({
			narration: params.scene.narration,
			duration: params.scene.duration,
			language: params.language,
		})
	) {
		reasons.push(
			"the narration is too short for subtitle display — add at least one concrete visual or tension detail to meet the reading time requirement",
		);
	}
	reasons.push(...getNarrativeRoleNarrationReasons(params.scene));
	return reasons;
}

function normalizeForNarrationCheck(value: string | null | undefined): string {
	return (value ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[’']/g, " ")
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function hasAnyTerm(text: string, terms: string[]): boolean {
	return terms.some((term) => text.includes(term));
}

function hasFinalEngagementTrigger(scene: SceneBlueprint): boolean {
	const narration = normalizeForNarrationCheck(scene.narration);
	const rawNarration = scene.narration ?? "";
	if (rawNarration.includes("?")) return true;

	return hasAnyTerm(narration, [
		// French direct address / choice / dilemma / open-loop cues
		"toi",
		"vous",
		"votre",
		"aurais",
		"ferais",
		"choisis",
		"choisir",
		"courir",
		"filme",
		"continuer",
		"rester",
		"fuir",
		"dites moi",
		"selon vous",
		"a votre place",
		"vous faites quoi",
		"je fais quoi",
		// English equivalents
		"you",
		"your",
		"would",
		"choose",
		"run",
		"film",
		"keep filming",
		"stay",
		"leave",
		"what would",
		"what do i",
		"in my place",
	]);
}

function getNarrativeRole(scene: SceneBlueprint): string | null {
	const role = scene.sceneSignals?.narrativeRole ?? scene.sceneSignals?.creatorArcRole;
	if (!role) return null;
	return normalizeNarrativeRole(String(role));
}

function getNarrativeRoleNarrationReasons(scene: SceneBlueprint): string[] {
	const role = getNarrativeRole(scene);
	const reasons: string[] = [];

	if (scene.storyPhase === "cta" && !hasFinalEngagementTrigger(scene)) {
		reasons.push(
			"final cta narration must land the payoff as a specific comment trigger: a question, choice, dilemma, contradiction, or open loop tied to this video's premise",
		);
	}

	if (!role) return reasons;

	const narration = normalizeForNarrationCheck(scene.narration);

	if (!SPECULATIVE_ARC_ROLES.has(role)) return reasons;

	if (
		role === "setup_stakes" &&
		!hasAnyTerm(narration, [
			"monde",
			"regle",
			"maintenant",
			"desormais",
			"plus",
			"jamais",
			"enjeu",
			"risque",
			"controle",
			"world",
			"rule",
			"now",
			"no longer",
			"never",
			"stakes",
			"control",
		])
	) {
		reasons.push(
			"setup_stakes narration must state the world rule and why it matters, not just label the place",
		);
	}

	if (
		role === "unexpected_hook" &&
		!hasAnyTerm(narration, [
			"mais",
			"pourtant",
			"etrange",
			"normal",
			"banal",
			"impossible",
			"regarde",
			"observe",
			"but",
			"yet",
			"strange",
			"normal",
			"ordinary",
			"impossible",
			"watches",
			"observes",
		])
	) {
		reasons.push(
			"unexpected_hook narration must make the strange normal action feel watchable and surprising",
		);
	}

	if (
		role === "explanation_escalation" &&
		!hasAnyTerm(narration, [
			"explique",
			"comprend",
			"car",
			"parce",
			"chez",
			"systeme",
			"rituel",
			"comportement",
			"preuve",
			"consequence",
			"explains",
			"understands",
			"because",
			"system",
			"ritual",
			"behavior",
			"proof",
			"consequence",
		])
	) {
		reasons.push(
			"explanation_escalation narration must reveal the system, rule, cause, or consequence behind the action",
		);
	}

	if (
		role === "twist_punchline" &&
		!hasAnyTerm(narration, [
			"mais",
			"ne dit pas",
			"en fait",
			"revele",
			"panneau",
			"prison",
			"habitat",
			"twist",
			"ironie",
			"but",
			"does not say",
			"actually",
			"reveals",
			"sign",
			"prison",
			"habitat",
			"irony",
		])
	) {
		reasons.push(
			"twist_punchline narration must reframe the scene with a contradiction, irony, or concrete reveal",
		);
	}

	if (
		role === "cta_aftertaste" &&
		!hasAnyTerm(narration, [
			"plus etrange",
			"ce n est pas",
			"personne",
			"sortir",
			"reste",
			"question",
			"derangeant",
			"finalement",
			"the strangest",
			"is not",
			"nobody",
			"exit",
			"leave",
			"question",
			"unsettling",
			"in the end",
		])
	) {
		reasons.push(
			"cta_aftertaste narration must leave a lingering final thought, unease, question, or open loop",
		);
	}

	return reasons;
}

export function findHighRiskSceneBlueprints(blueprints: SceneBlueprint[]): SceneBlueprint[] {
	return blueprints.filter((scene) => scene.sceneSignals?.contentWarning != null);
}

export function findWeakSceneBlueprints(
	blueprints: SceneBlueprint[],
	language: ProjectLanguage,
	visualStyle?: CanonicalVisualStyle,
): SceneBlueprint[] {
	return blueprints.filter(
		(scene, index) =>
			getWeakSceneReasons({
				scene,
				language,
				visualStyle,
				sceneIndex: index,
				sceneCount: blueprints.length,
			}).length > 0,
	);
}
