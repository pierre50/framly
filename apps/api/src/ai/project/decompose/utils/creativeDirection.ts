import {
	normalizeNarrativeRole,
	SCENE_DURATION_OPTIONS,
	type SceneDurationOption,
} from "@framly/shared";
import type { PlannedScene } from "../planning/scenePlan";
import type { StoryPhase } from "../quality/sceneQuality";
import { normalizeCompactPromptField } from "./helpers";

interface ParsedCreativeDirection {
	coreIdea?: string;
	visualIdentity?: string;
	mustPreserve?: string[];
	mainReveal?: string;
	progression?: string[];
	doNotAdd?: string[];
	typeUse?: string;
	tiktokHook?: string;
	videoTitle?: string;
	socialHashtags?: string[];
	youtubeDescription?: string;
	viralAngle?: string;
	iconicSignal?: string;
	scenes?: ParsedCreativeScene[];
}

interface ParsedCreativeScene {
	order?: number;
	duration?: number;
	narrativeRole?: string;
	storyboardBrief?: string;
	goal?: string;
	intent?: string;
	energy?: string;
	ambience?: string;
	userBeat?: string;
	visualBeat?: string;
	reveal?: string;
	forbidden?: string[];
	narration?: string;
	motionBeat?: string;
	locationAnchor?: string;
	knowledgeBeat?: string;
	cameraDistance?: string;
	ambientAudio?: string;
}

function normalizeCreativeList(value?: string[] | null): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item) => item?.trim().replace(/\s+/g, " "))
		.filter((item): item is string => Boolean(item))
		.slice(0, 12);
}

export function normalizeSocialHashtags(value?: string[] | null): string[] {
	if (!Array.isArray(value)) return [];
	const tags = value
		.map((item) =>
			item
				?.trim()
				.replace(/^#+/, "")
				.normalize("NFD")
				.replace(/[\u0300-\u036f]/g, "")
				.replace(/[^a-zA-Z0-9_]+/g, "")
				.toLowerCase(),
		)
		.filter((item): item is string => Boolean(item))
		.map((item) => `#${item}`)
		.filter((item, index, array) => array.indexOf(item) === index)
		.slice(0, 12);

	return tags.length ? tags : [];
}

export function normalizeYoutubeDescription(value?: string | null): string {
	const cleaned = value?.trim().replace(/\s+/g, " ") ?? "";
	return cleaned.slice(0, 5000);
}

function normalizeCreativeDirection(
	value?: ParsedCreativeDirection | null,
): Required<Omit<ParsedCreativeDirection, "scenes">> & {
	scenes: Required<ParsedCreativeScene>[];
} {
	return {
		coreIdea: value?.coreIdea?.trim() || "Follow the user's prompt directly.",
		visualIdentity:
			value?.visualIdentity?.trim() ||
			"Make the result specific, concrete, and visually readable.",
		mustPreserve: normalizeCreativeList(value?.mustPreserve),
		mainReveal: value?.mainReveal?.trim() || "",
		progression: normalizeCreativeList(value?.progression),
		doNotAdd: normalizeCreativeList(value?.doNotAdd),
		typeUse:
			value?.typeUse?.trim() ||
			"Use the selected type as filming grammar only. Do not replace the user's story.",
		tiktokHook:
			value?.tiktokHook?.trim() ||
			"Make every scene contain a concrete, user-specific visual reason to keep watching.",
		videoTitle: value?.videoTitle?.trim() || "",
		socialHashtags: normalizeSocialHashtags(value?.socialHashtags),
		youtubeDescription: normalizeYoutubeDescription(value?.youtubeDescription),
		viralAngle: value?.viralAngle?.trim() || "",
		iconicSignal: value?.iconicSignal?.trim() || "",
		scenes: [],
	};
}

export function normalizeDirectorScenePlan(
	value: ParsedCreativeDirection | null | undefined,
	fallbackScenes: Array<{
		order: number;
		duration: SceneDurationOption;
		narrativeRole?: string;
		goal: string;
		intent: string;
		energy: string;
		ambience: string;
		storyPhase?: StoryPhase;
	}>,
	options?: {
		lockDurations?: boolean;
		lockNarrativeRoles?: boolean;
		flexHookDuration?: boolean;
	},
): Array<{
	order: number;
	duration: SceneDurationOption;
	narrativeRole: string;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	storyPhase: StoryPhase;
	storyboardBrief: string;
	userBeat: string;
	visualBeat: string;
	reveal: string;
	forbidden: string[];
	narration: string;
	motionBeat: string;
	locationAnchor: string;
	knowledgeBeat: string;
	cameraDistance: string;
	ambientAudio: string;
}> {
	return fallbackScenes.map((fallback, index) => {
		const scene = value?.scenes?.[index];
		const isHook = index === 0;
		const llmDuration = scene?.duration as SceneDurationOption;
		const duration =
			(options?.lockDurations && !(isHook && options?.flexHookDuration)) ||
			!SCENE_DURATION_OPTIONS.includes(llmDuration)
				? fallback.duration
				: llmDuration;

		// Guard: use the planner's narrativeRole when lockNarrativeRoles is set (vlogs),
		// or when the LLM returns a phrase longer than 6 words (garbage/full-brief as role).
		const llmNarrativeRole = scene?.narrativeRole?.trim();
		const isCompactRole = !!llmNarrativeRole && llmNarrativeRole.split(/\s+/).length <= 6;
		const useLlmRole = !options?.lockNarrativeRoles && isCompactRole;

		return {
			order: typeof scene?.order === "number" ? scene.order : fallback.order,
			duration,
			narrativeRole: normalizeNarrativeRole(
				(useLlmRole ? llmNarrativeRole : null) ?? fallback.narrativeRole ?? fallback.goal,
			),
			goal:
				normalizeCompactPromptField(scene?.goal, fallback.goal) ??
				fallback.goal,
			intent:
				normalizeCompactPromptField(scene?.intent, fallback.intent) ??
				fallback.intent,
			energy:
				normalizeCompactPromptField(scene?.energy, fallback.energy) ??
				fallback.energy,
			ambience:
				normalizeCompactPromptField(scene?.ambience, fallback.ambience) ??
				fallback.ambience,
			storyPhase: fallback.storyPhase ?? "build",
			storyboardBrief:
				scene?.storyboardBrief?.trim().replace(/\s+/g, " ") ||
				scene?.userBeat?.trim().replace(/\s+/g, " ") ||
				scene?.goal?.trim().replace(/\s+/g, " ") ||
				fallback.goal,
			userBeat: normalizeCompactPromptField(scene?.userBeat) ?? "",
			visualBeat: normalizeCompactPromptField(scene?.visualBeat) ?? "",
			reveal: normalizeCompactPromptField(scene?.reveal) ?? "",
			forbidden: normalizeCreativeList(scene?.forbidden),
			narration: scene?.narration?.trim().replace(/\s+/g, " ") || "",
			motionBeat:
				normalizeCompactPromptField(scene?.motionBeat) ??
				normalizeCompactPromptField(scene?.visualBeat) ??
				"",
			locationAnchor:
				normalizeCompactPromptField(scene?.locationAnchor) ??
				normalizeCompactPromptField(scene?.storyboardBrief?.split(".")[0]) ??
				normalizeCompactPromptField(scene?.userBeat) ??
				"",
			knowledgeBeat: normalizeCompactPromptField(scene?.knowledgeBeat) ?? "",
			cameraDistance: normalizeCompactPromptField(scene?.cameraDistance) ?? "",
			ambientAudio: normalizeCompactPromptField(scene?.ambientAudio) ?? "",
		};
	});
}

export function formatCreativeDirectionForPrompt(
	direction: Required<ParsedCreativeDirection>,
): string {
	const list = (items: string[]) =>
		items.length ? items.map((item) => `- ${item}`).join("\n") : "- None";

	return `CREATIVE DIRECTION BIBLE
Core idea: ${direction.coreIdea}
Visual identity: ${direction.visualIdentity}
Viral angle: ${direction.viralAngle || "None"}
Iconic signal: ${direction.iconicSignal || "None"}
Main reveal: ${direction.mainReveal || "None"}
Type usage: ${direction.typeUse}
TikTok hook principle: ${direction.tiktokHook}
Social hashtags: ${direction.socialHashtags.length ? direction.socialHashtags.join(" ") : "None"}
YouTube description: ${direction.youtubeDescription || "None"}

Must preserve from the user prompt:
${list(direction.mustPreserve)}

Scene progression:
${list(direction.progression)}

Locked scene plan:
${
	direction.scenes.length
		? direction.scenes
				.map((scene) => {
					const s = scene as typeof scene & {
						narration?: string;
						motionBeat?: string;
						locationAnchor?: string;
						knowledgeBeat?: string;
					};
					return `- Scene ${s.order} (${s.duration}s): narrativeRole=${s.narrativeRole || "none"}; goal=${s.goal}; ${s.narration ? `LOCKED_NARRATION="${s.narration}"; ` : ""}knowledgeBeat=${s.knowledgeBeat || "none"}; cameraDistance=${s.cameraDistance || "none"}; ambientAudio=${s.ambientAudio || "none"}; userBeat=${s.userBeat}; visualBeat=${s.visualBeat}; reveal=${s.reveal}; intent=${s.intent}; energy=${s.energy}; ambience=${s.ambience}; motionBeat=${s.motionBeat || "none"}; locationAnchor=${s.locationAnchor || "none"}; forbidden=${(s.forbidden || []).join("; ") || "None"}`;
				})
				.join("\n")
		: "- None"
}

Do not add:
${list(direction.doNotAdd)}`;
}

export function normalizeCreativeDirectionPayload(
	value?: ParsedCreativeDirection | null,
): Required<Omit<ParsedCreativeDirection, "scenes">> & {
	scenes: Required<ParsedCreativeScene>[];
} {
	return normalizeCreativeDirection(value);
}

export type { ParsedCreativeDirection };
export type { PlannedScene };
