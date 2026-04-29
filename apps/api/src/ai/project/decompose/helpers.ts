import {
	type DecomposedScene,
	getAmbienceTrackById,
	getNarrationCharacterLimit,
	normalizeNarrativeRole,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	SCENE_DURATION_OPTIONS,
	type SceneDurationOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoTone,
} from "@framly/shared";
import type { PlannedScene } from "./index";
import {
	normalizeSceneKeyword as normalizeSceneKeywordFromValidation,
	normalizeSceneNarration as normalizeSceneNarrationFromValidation,
} from "./validation";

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
}

export function enforceNarrationCharacterLimit(params: {
	narration: string;
	duration: SceneDurationOption;
	language: ProjectLanguage;
}): string {
	const maxCharacters = getNarrationCharacterLimit(
		params.duration,
		params.language,
	);
	const normalized =
		normalizeSceneNarrationFromValidation(params.narration) ??
		params.narration.trim();

	if (normalized.length <= maxCharacters) {
		return normalized;
	}

	const sentences =
		normalized.match(/[^.!?…]+[.!?…]?/g)?.map((part) => part.trim()) ?? [];
	let shortened = "";

	for (const sentence of sentences) {
		const candidate = shortened ? `${shortened} ${sentence}` : sentence;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	if (shortened) {
		return shortened;
	}

	const clauses = normalized
		.split(/(?<=[,:;])\s+/)
		.map((part) => part.trim())
		.filter(Boolean);
	shortened = "";
	for (const clause of clauses) {
		const candidate = shortened ? `${shortened} ${clause}` : clause;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	if (shortened) {
		return shortened.replace(/[,:;.!?…\s]+$/g, "");
	}

	const words = normalized.split(/\s+/).filter(Boolean);
	shortened = "";
	for (const word of words) {
		const candidate = shortened ? `${shortened} ${word}` : word;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	const cleanShortened = shortened.replace(/[,:;.!?…\s]+$/g, "");
	const lastSentenceBoundary = Math.max(
		cleanShortened.lastIndexOf("."),
		cleanShortened.lastIndexOf("!"),
		cleanShortened.lastIndexOf("?"),
		cleanShortened.lastIndexOf("…"),
	);
	if (lastSentenceBoundary >= 12) {
		return cleanShortened.slice(0, lastSentenceBoundary + 1).trim();
	}

	// No sentence boundary in the word-truncated result — find the last comma/semicolon
	// to cut at a natural clause break rather than leaving a dangling phrase
	const lastClauseBoundary = Math.max(
		cleanShortened.lastIndexOf(","),
		cleanShortened.lastIndexOf(";"),
	);
	if (lastClauseBoundary >= 12) {
		return cleanShortened.slice(0, lastClauseBoundary).trim();
	}

	// No punctuation boundary found — avoid ending on a dangling article, preposition, or
	// conjunction ("du", "de", "le", "la", "les", "un", "une", "au", "aux", "et", "ou", "à").
	// These cut points produce incomplete phrases worse than a one-word trim.
	const DANGLING_WORDS =
		/\s+(du|de|le|la|les|un|une|au|aux|et|ou|à|par|en|sur|sous|dans|vers|avec)$/i;
	const trimmed = cleanShortened.replace(DANGLING_WORDS, "");
	if (trimmed.length >= 8) return trimmed;

	return cleanShortened;
}

export function getNarrationCharacterTargetRange(
	duration: SceneDurationOption,
	language: ProjectLanguage,
): { min: number; ideal: number; max: number } {
	const max = getNarrationCharacterLimit(duration, language);

	return {
		min: Math.max(1, Math.floor(max * 0.85)),
		ideal: Math.max(1, Math.floor(max * 0.95)),
		max,
	};
}

export function isNarrationTooThin(params: {
	narration?: string | null;
	duration: SceneDurationOption;
	language: ProjectLanguage;
}): boolean {
	const normalized =
		normalizeSceneNarrationFromValidation(params.narration) ??
		params.narration?.trim() ??
		"";
	if (!normalized) return true;

	const words = normalized.split(/\s+/).filter(Boolean);
	const range = getNarrationCharacterTargetRange(
		params.duration,
		params.language,
	);
	const minCharacters = Math.max(30, range.min);
	const minWords = params.duration === 10 ? 10 : params.duration === 7 ? 8 : 6;

	return normalized.length < minCharacters || words.length < minWords;
}

export function normalizeCompactPromptField(
	text?: string | null,
	fallback?: string | null,
): string | null {
	const cleaned =
		normalizeSceneKeywordFromValidation(text) ??
		normalizeSceneKeywordFromValidation(fallback) ??
		null;

	if (!cleaned) return null;
	return cleaned.split(/\s+/).slice(0, 18).join(" ");
}

export function normalizeCharacterId(id: string): string {
	return id
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, "-")
		.replace(/-+/g, "-")
		.replace(/^-|-$/g, "");
}

export function normalizeMediaPrompt(text?: string | null): string | null {
	const cleaned = text?.trim().replace(/\s+/g, " ");
	return cleaned ? cleaned.slice(0, 5000) : null;
}

export function normalizeTransitionType(
	value?: string | null,
	intent?: string | null,
): DecomposedScene["transitionType"] {
	const normalized = value?.trim().toLowerCase();
	switch (normalized) {
		case "enter":
		case "approach":
		case "observe":
		case "discover":
		case "escalate":
		case "reveal":
		case "payoff":
			return normalized;
		default:
			break;
	}

	switch (intent?.trim().toLowerCase()) {
		case "hook":
			return "enter";
		case "setup":
		case "development":
			return "observe";
		case "escalation":
			return "escalate";
		case "reveal":
			return "reveal";
		case "climax":
		case "payoff":
			return "payoff";
		default:
			return "discover";
	}
}

export function normalizeSceneSignals(
	value?: Record<string, string | null> | null,
): Record<string, string | null> | null {
	if (!value) return null;

	const entries = Object.entries(value)
		.map(([key, raw]) => {
			const cleanedKey = key.trim();
			if (!cleanedKey) return null;
			// Use a higher word limit for signals than compact fields — scene signals
			// often carry multi-word historical/scientific anchors that lose meaning at 18 words.
			const normalized = normalizeSceneKeywordFromValidation(raw);
			if (!normalized) return null;
			const extended = normalized.split(/\s+/).slice(0, 30).join(" ");
			return extended ? [cleanedKey, extended] : null;
		})
		.filter(
			(entry): entry is [string, string] =>
				Array.isArray(entry) && entry.length === 2,
		)
		.slice(0, 12);

	if (!entries.length) return null;
	return Object.fromEntries(entries);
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
	}>,
	options?: {
		lockDurations?: boolean;
	},
): Array<{
	order: number;
	duration: SceneDurationOption;
	narrativeRole: string;
	goal: string;
	intent: string;
	energy: string;
	ambience: string;
	storyboardBrief: string;
	userBeat: string;
	visualBeat: string;
	reveal: string;
	forbidden: string[];
}> {
	return fallbackScenes.map((fallback, index) => {
		const scene = value?.scenes?.[index];
		const duration =
			options?.lockDurations ||
			!SCENE_DURATION_OPTIONS.includes(scene?.duration as SceneDurationOption)
				? fallback.duration
				: (scene?.duration as SceneDurationOption);

		return {
			order: typeof scene?.order === "number" ? scene.order : fallback.order,
			duration,
			narrativeRole: normalizeNarrativeRole(
				scene?.narrativeRole ?? fallback.narrativeRole ?? fallback.goal,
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
			storyboardBrief:
				scene?.storyboardBrief?.trim().replace(/\s+/g, " ") ||
				scene?.userBeat?.trim().replace(/\s+/g, " ") ||
				scene?.goal?.trim().replace(/\s+/g, " ") ||
				fallback.goal,
			userBeat: normalizeCompactPromptField(scene?.userBeat) ?? "",
			visualBeat: normalizeCompactPromptField(scene?.visualBeat) ?? "",
			reveal: normalizeCompactPromptField(scene?.reveal) ?? "",
			forbidden: normalizeCreativeList(scene?.forbidden),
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
Main reveal: ${direction.mainReveal || "None"}
Type usage: ${direction.typeUse}
TikTok hook principle: ${direction.tiktokHook}
Social hashtags: ${direction.socialHashtags.length ? direction.socialHashtags.join(" ") : "None"}

Must preserve from the user prompt:
${list(direction.mustPreserve)}

Scene progression:
${list(direction.progression)}

Locked scene plan:
${
	direction.scenes.length
		? direction.scenes
				.map(
					(scene) =>
						`- Scene ${scene.order} (${scene.duration}s): narrativeRole=${scene.narrativeRole || "none"}; goal=${scene.goal}; userBeat=${scene.userBeat}; visualBeat=${scene.visualBeat}; reveal=${scene.reveal}; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${(scene.forbidden || []).join("; ") || "None"}`,
				)
				.join("\n")
		: "- None"
}

Do not add:
${list(direction.doNotAdd)}`;
}

export function buildOutputSettingsInstruction(params: {
	plannedScenes: Array<{ order: number; duration: SceneDurationOption }>;
	targetDurationSeconds?: TargetDurationOption;
	audioMode: VideoAudioMode;
	subtitleEnabled: boolean;
	keepSourceAudioWhenAvailable: boolean;
	ambienceTrackId?: string | null;
}): string {
	const totalDuration = params.plannedScenes.reduce(
		(sum, scene) => sum + scene.duration,
		0,
	);
	const targetDuration = params.targetDurationSeconds ?? totalDuration;
	const durationPlan = params.plannedScenes
		.map((scene) => `scene ${scene.order}: ${scene.duration}s`)
		.join(", ");
	const ambienceTrack = getAmbienceTrackById(params.ambienceTrackId);
	const ambience = ambienceTrack
		? `${ambienceTrack.label}; mood tags: ${ambienceTrack.tags.join(", ")}`
		: "none selected";
	const audio =
		params.audioMode === "none"
			? "no voice-over in the final video"
			: "voice-over narration in the final video";
	const subtitles = params.subtitleEnabled
		? "subtitles may be shown, but the visuals must still carry the story"
		: "subtitles are disabled; do not rely on captions, readable text, title cards, or on-screen writing to explain the story";
	const sourceAudio = params.keepSourceAudioWhenAvailable
		? "source clip audio may remain if the generated clips provide it; do not depend on spoken dialogue"
		: "source clip audio will be muted; communicate through visuals, motion, ambience, and optional narration only";

	return `FORM OUTPUT SETTINGS:
- Requested total duration: ${targetDuration}s; locked generated duration plan: ${totalDuration}s (${durationPlan}).
- Audio: ${audio}.
- Subtitles: ${subtitles}.
- Source clip audio: ${sourceAudio}.
- Selected ambience/music: ${ambience}. Use it only as mood guidance; do not ask the image or video model to create music.`;
}

export function buildEmotionalVisualInstruction(params: {
	audioMode: VideoAudioMode;
	subtitleEnabled: boolean;
	tone: VideoTone;
}): string {
	const needsImageOnlyClarity =
		params.audioMode === "none" && !params.subtitleEnabled;
	const emotionalTone = params.tone === "dramatic" || params.tone === "serious";

	if (!needsImageOnlyClarity && !emotionalTone) {
		return `EMOTIONAL READABILITY:
- Make every scene carry a visible stake through action, reaction, contrast, or consequence.
- Use objects and atmosphere as support, not as a substitute for the scene's main emotional beat.`;
	}

	return `EMOTIONAL READABILITY:
- The emotion must be readable from the image and motion alone, without narration or subtitles.
- When the user's prompt asks for an emotional story, prefer the specific emotional beats written by the user over symbolic atmosphere.
- If the prompt is vague, emotional beats can come from human decisions, separation, hesitation, protective gestures, blocked movement, eye-line, posture, distance between people, and visible tradeoffs.
- Abandoned objects can support the emotion, but they should not replace the main emotional beat when the user's prompt asks for people or vulnerable characters.
- Avoid long purely contemplative empty-street beats in the middle of the video unless the user explicitly asks for that pacing.
- Make sadness come from a specific visible situation, not from generic atmosphere words like "somber", "contemplative", or "haunting".`;
}

export function buildStoryboardLanguageInstruction(
	language: ProjectLanguage,
): string {
	return language === "fr"
		? `STORYBOARD LANGUAGE:
- Write every scene brief in French.
- Keep the wording natural, short, and editable by a French-speaking user.
- Do not return English scene briefs.`
		: `STORYBOARD LANGUAGE:
- Write every scene brief in English.
- Keep the wording natural, short, and editable by an English-speaking user.`;
}

export function resolveManualStoryboardPlan(
	sceneBriefs: StoryboardSceneBrief[] | undefined,
): PlannedScene[] | null {
	if (!sceneBriefs?.length) return null;
	const sorted = [...sceneBriefs]
		.map((scene, index) => ({
			...scene,
			order:
				Number.isInteger(scene.order) && scene.order > 0
					? scene.order
					: index + 1,
			brief: scene.brief.trim().replace(/\s+/g, " "),
		}))
		.filter((scene) => scene.brief)
		.sort((left, right) => left.order - right.order)
		.slice(0, 10);

	if (!sorted.length) return null;

	return sorted.map((scene, index) => {
		const order = index + 1;
		const isFirst = index === 0;
		const isLast = index === sorted.length - 1;
		return {
			order,
			duration: scene.duration,
			narrativeRole: scene.narrativeRole
				?.trim()
				.replace(/\s+/g, "_")
				.toLowerCase(),
			goal: scene.narrativeRole
				? `${scene.narrativeRole}: ${scene.brief}`.slice(0, 500)
				: scene.brief.slice(0, 500),
			intent: isFirst ? "hook" : isLast ? "payoff" : "development",
			storyPhase: (isFirst
				? "hook"
				: isLast
					? "payoff"
					: "build") as import("./quality").StoryPhase,
			energy: isFirst
				? "clear opening beat"
				: isLast
					? "resolved final beat"
					: "story progression",
			ambience: "match the user's storyboard beat",
		};
	});
}

export function formatManualStoryboardInstruction(
	sceneBriefs: StoryboardSceneBrief[] | undefined,
): string {
	if (!sceneBriefs?.length) return "";
	const lines = sceneBriefs
		.slice()
		.sort((left, right) => left.order - right.order)
		.map((scene, index) => {
			const mustPreserve =
				scene.mustPreserve?.filter(Boolean).join("; ") || "none";
			const forbidden = scene.forbidden?.filter(Boolean).join("; ") || "none";
			return `- Scene ${index + 1} (${scene.duration}s): ${scene.brief.trim().replace(/\s+/g, " ")}
  narrativeRole=${normalizeNarrativeRole(scene.narrativeRole) || "none"}
  userBeat=${scene.userBeat?.trim().replace(/\s+/g, " ") || "none"}
  visualBeat=${scene.visualBeat?.trim().replace(/\s+/g, " ") || "none"}
  reveal=${scene.reveal?.trim().replace(/\s+/g, " ") || "none"}
  mustPreserve=${mustPreserve}
  forbidden=${forbidden}`;
		})
		.join("\n");

	return `USER-LOCKED STORYBOARD:
${lines}

Storyboard rules:
- Treat these scene briefs as locked story beats.
- Do not replace them with a new narrative arc.
- You may only clarify, compress, and translate each beat into narration, structured visual fields, imagePrompt, and videoPrompt.
- Preserve the order, duration, emotional focus, characters, objects, and consequences written in each scene brief.
- Treat narrativeRole, userBeat, visualBeat, reveal, and mustPreserve as continuity memory that must survive into the generated prompts unless the user explicitly edited the scene to remove that idea.
- If narrativeRole is present, narration must perform that role rhetorically; do not reduce it to a plain description of visible action.
- Never flatten a people-focused scene into generic atmosphere, props, or empty locations when the locked storyboard contains human stakes.`;
}

export function formatProjectBibleInstruction(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
}): string {
	const castLines = params.casting?.length
		? params.casting
				.map((character) => {
					const traits = character.physicalTraits.join("; ") || "none";
					const wardrobe = character.wardrobe.join("; ") || "none";
					const mustKeep = character.mustKeep.join("; ") || "none";
					return `- ${character.id}: ${character.label} (${character.role})
  ageApprox=${character.ageApprox ?? "none"}
  presentation=${character.presentation ?? "none"}
  physicalTraits=${traits}
  wardrobe=${wardrobe}
  mustKeep=${mustKeep}`;
				})
				.join("\n")
		: "- none";

	const continuity = params.continuity
		? `- timeOfDay=${params.continuity.timeOfDay ?? "none"}
- weather=${params.continuity.weather ?? "none"}
- era=${params.continuity.era ?? "none"}
- locationContext=${params.continuity.locationContext ?? "none"}
- visualContinuityRules=${
				params.continuity.visualContinuityRules.join("; ") || "none"
			}
- visualMotifs=${params.continuity.visualMotifs.join("; ") || "none"}
- destructionProgression=${
				params.continuity.destructionProgression.join("; ") || "none"
			}
- lightingProgression=${
				params.continuity.lightingProgression.join("; ") || "none"
			}
- locations=${
				params.continuity.locations
					.map(
						(location) =>
							`${location.id}: ${location.label} (${location.kind ?? "none"}) [${location.anchorDetails.join("; ") || "no anchors"}]`,
					)
					.join(" | ") || "none"
			}
- sceneDirectives=${
				params.continuity.sceneDirectives
					.map(
						(directive) =>
							`scene ${directive.sceneOrder}: location=${directive.locationId ?? "none"}; focusCharacters=${directive.focusCharacterIds.join("; ") || "none"}; composition=${directive.composition ?? "none"}; emotionalState=${directive.emotionalState ?? "none"}; relationshipDynamic=${directive.relationshipDynamic ?? "none"}; requiredContinuity=${directive.requiredContinuity.join("; ") || "none"}; environmentalCarryover=${directive.environmentalCarryover.join("; ") || "none"}; excludedElements=${directive.excludedElements.join("; ") || "none"}`,
					)
					.join(" | ") || "none"
			}`
		: "- none";

	return `PROJECT casting BIBLE:
${castLines}

PROJECT CONTINUITY BIBLE:
${continuity}

Bible rules:
- Keep recurring characters visually stable across scenes.
- If a scene brief clearly implies night, dinner, evening, or another strong continuity cue, preserve it.
- Do not silently swap identity, age bracket, silhouette, or wardrobe for recurring characters.
- Use scene directives selectively: only apply the directive that matches the current scene order/storyboard beat.
- Use the continuity bible as a hard constraint unless the storyboard explicitly changes it.`;
}

export function normalizeCreativeDirectionPayload(
	value?: ParsedCreativeDirection | null,
): Required<Omit<ParsedCreativeDirection, "scenes">> & {
	scenes: Required<ParsedCreativeScene>[];
} {
	return normalizeCreativeDirection(value);
}

export type { ParsedCreativeDirection };

// ---------------------------------------------------------------------------
// JSON parsing utilities (merged from aiJson.ts)
// ---------------------------------------------------------------------------

function extractJsonBlock(raw: string): string {
	const trimmed = raw.trim();
	const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fencedMatch?.[1]) return fencedMatch[1].trim();

	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		return trimmed.slice(firstBrace, lastBrace + 1);
	}
	return trimmed;
}

export function parseJson<T>(raw: string): T {
	return JSON.parse(extractJsonBlock(raw)) as T;
}

export function tryParseJson<T>(raw: string | null | undefined): T | null {
	if (!raw) return null;
	try {
		return parseJson<T>(raw);
	} catch {
		return null;
	}
}
