import { randomUUID } from "node:crypto";
import { fal } from "@fal-ai/client";
import {
	type DecomposedScene,
	getAmbienceTrackById,
	getNarrationCharacterLimit,
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectAiCallRequestKind,
	type SceneCountOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoAudioMode,
	type VideoCharacter,
	type ProjectLanguage,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import OpenAI from "openai";
import { deriveSceneSignals } from "../../services/project/deriveSceneSignals";
import {
	buildImagePromptFromScene,
	buildVideoPromptFromScene,
	finalizeScenePromptPackages,
} from "../../services/project/scenePrompts";
import {
	buildFakeDecomposition as buildFakeDecompositionFromFallbacks,
	buildFallbackSceneContent as buildFallbackSceneContentFromFallbacks,
} from "./decomposeFallbacks";
import type { PlannedScene } from "./decomposeRules";
import {
	buildCharacterInstruction as buildCharacterInstructionFromRules,
	buildPromptContinuityPack as buildPromptContinuityPackFromRules,
	buildSceneContinuityContext,
	getPlanningBiasInstruction as getPlanningBiasInstructionFromRules,
	AUDIO_MODE_INSTRUCTION as RULE_AUDIO_MODE_INSTRUCTION,
	GLOBAL_NARRATION_RULES as RULE_GLOBAL_NARRATION_RULES,
	LANGUAGE_INSTRUCTION as RULE_LANGUAGE_INSTRUCTION,
	NARRATION_FEW_SHOT as RULE_NARRATION_FEW_SHOT,
	PRESET_INSTRUCTION as RULE_PRESET_INSTRUCTION,
	SCENE_CONTINUITY_RULES as RULE_SCENE_CONTINUITY_RULES,
	TONE_INSTRUCTION as RULE_TONE_INSTRUCTION,
	resolveScenePlan as resolveScenePlanFromRules,
	usesNarrativeArc as usesNarrativeArcFromRules,
} from "./decomposeRules";
import { buildExpectedSceneSignalFieldsInstruction } from "./decomposeSignalFields";
import {
	normalizeSceneKeyword as normalizeSceneKeywordFromValidation,
	normalizeSceneNarration as normalizeSceneNarrationFromValidation,
	violatesTypeQuality as violatesTypeQualityFromValidation,
} from "./decomposeValidation";
import { isFakeMode } from "./fakeMode";

interface DecomposeResult {
	scenes: DecomposedScene[];
	userError?: string;
}

export type TextGenerationProvider = "fal" | "openai";

interface ParsedScene {
	order?: number;
	narration?: string;
	sceneKeyword?: string;
	visualSubject?: string;
	discoveryPoint?: string;
	motionBeat?: string;
	locationAnchor?: string;
	transitionType?: string;
	sceneSignals?: Record<string, string | null>;
	imagePrompt?: string;
	videoPrompt?: string;
	duration?: number;
}

interface ParsedDecomposeResponse {
	scenes?: ParsedScene[];
}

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
	scenes?: ParsedCreativeScene[];
}

interface ParsedCreativeScene {
	order?: number;
	duration?: number;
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

interface FalAnyLLMResponse {
	output?: string;
	text?: string;
	response?: string;
}

export interface TextGenerationLogEntry {
	traceGroupId: string;
	step: "decompose";
	requestKind: ProjectAiCallRequestKind;
	provider: TextGenerationProvider;
	model: string | null;
	status: "success" | "error";
	inputTokens: number | null;
	outputTokens: number | null;
	totalTokens: number | null;
	latencyMs: number;
	startedAt: string;
	finishedAt: string;
	systemPrompt: string;
	userPrompt: string;
	finalPrompt: string;
	requestPayload: Record<string, unknown>;
	responsePayload: Record<string, unknown> | null;
	responseText: string | null;
	errorMessage: string | null;
	metadata: Record<string, unknown>;
}

const FAL_TEXT_MODEL = "anthropic/claude-3.5-sonnet";

function extractJsonBlock(raw: string): string {
	const trimmed = raw.trim();
	const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fencedMatch?.[1]) {
		return fencedMatch[1].trim();
	}

	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		return trimmed.slice(firstBrace, lastBrace + 1);
	}

	return trimmed;
}

function parseJson<T>(raw: string): T {
	return JSON.parse(extractJsonBlock(raw)) as T;
}

function tryParseJson<T>(raw: string | null | undefined): T | null {
	if (!raw) return null;

	try {
		return parseJson<T>(raw);
	} catch {
		return null;
	}
}

function enforceNarrationCharacterLimit(params: {
	narration: string;
	duration: 5 | 7 | 10;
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
		normalized.match(/[^.!?]+[.!?]?/g)?.map((part) => part.trim()) ?? [];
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
		return shortened.replace(/[,:;.!?\s]+$/g, "");
	}

	const words = normalized.split(/\s+/).filter(Boolean);
	shortened = "";
	for (const word of words) {
		const candidate = shortened ? `${shortened} ${word}` : word;
		if (candidate.length > maxCharacters) break;
		shortened = candidate;
	}

	return (
		shortened.replace(/[,:;.!?\s]+$/g, "") ||
		normalized.slice(0, maxCharacters).trim()
	);
}

function getNarrationCharacterTargetRange(
	duration: 5 | 7 | 10,
	language: ProjectLanguage,
): { min: number; ideal: number; max: number } {
	const max = getNarrationCharacterLimit(duration, language);

	return {
		min: Math.max(1, Math.floor(max * 0.85)),
		ideal: Math.max(1, Math.floor(max * 0.95)),
		max,
	};
}

function normalizeCompactPromptField(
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

function normalizeMediaPrompt(text?: string | null): string | null {
	const cleaned = text?.trim().replace(/\s+/g, " ");
	return cleaned ? cleaned.slice(0, 5000) : null;
}

function normalizeTransitionType(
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

function normalizeSceneSignals(
	value?: Record<string, string | null> | null,
): Record<string, string | null> | null {
	if (!value) return null;

	const entries = Object.entries(value)
		.map(([key, raw]) => {
			const cleanedKey = key.trim();
			if (!cleanedKey) return null;
			const cleanedValue = normalizeCompactPromptField(raw);
			return cleanedValue ? [cleanedKey, cleanedValue] : null;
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
		scenes: [],
	};
}

function normalizeDirectorScenePlan(
	value: ParsedCreativeDirection | null | undefined,
	fallbackScenes: Array<{
		order: number;
		duration: 5 | 7 | 10;
		goal: string;
		intent: string;
		energy: string;
		ambience: string;
	}>,
): Array<{
	order: number;
	duration: 5 | 7 | 10;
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
			scene?.duration === 5 || scene?.duration === 7 || scene?.duration === 10
				? scene.duration
				: fallback.duration;

		return {
			order: typeof scene?.order === "number" ? scene.order : fallback.order,
			duration,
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

function formatCreativeDirectionForPrompt(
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
						`- Scene ${scene.order} (${scene.duration}s): goal=${scene.goal}; userBeat=${scene.userBeat}; visualBeat=${scene.visualBeat}; reveal=${scene.reveal}; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${scene.forbidden || []}.join("; ") || "None"}`,
				)
				.join("\n")
		: "- None"
}

Do not add:
${list(direction.doNotAdd)}`;
}

function buildOutputSettingsInstruction(params: {
	plannedScenes: Array<{ order: number; duration: 5 | 7 | 10 }>;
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

function buildEmotionalVisualInstruction(params: {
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

function buildStoryboardLanguageInstruction(language: ProjectLanguage): string {
	return language === "fr"
		? `STORYBOARD LANGUAGE:
- Write every scene brief in French.
- Keep the wording natural, short, and editable by a French-speaking user.
- Do not return English scene briefs.`
		: `STORYBOARD LANGUAGE:
- Write every scene brief in English.
- Keep the wording natural, short, and editable by an English-speaking user.`;
}

function resolveManualStoryboardPlan(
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
		.slice(0, 7);

	if (!sorted.length) return null;

	return sorted.map((scene, index) => {
		const order = index + 1;
		const isFirst = index === 0;
		const isLast = index === sorted.length - 1;
		return {
			order,
			duration: scene.duration,
			goal: scene.brief.slice(0, 500),
			intent: isFirst ? "hook" : isLast ? "payoff" : "development",
			energy: isFirst
				? "clear opening beat"
				: isLast
					? "resolved final beat"
					: "story progression",
			ambience: "match the user's storyboard beat",
		};
	});
}

function formatManualStoryboardInstruction(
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
- Treat userBeat, visualBeat, reveal, and mustPreserve as continuity memory that must survive into the generated prompts unless the user explicitly edited the scene to remove that idea.
- Never flatten a people-focused scene into generic atmosphere, props, or empty locations when the locked storyboard contains human stakes.`;
}

function formatProjectBibleInstruction(params: {
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
}): string {
	const castLines =
		params.cast?.length
			? params.cast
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

	return `PROJECT CAST BIBLE:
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

export async function generateJsonText(params: {
	systemPrompt: string;
	userPrompt: string;
	provider: TextGenerationProvider;
	traceGroupId: string;
	requestKind: ProjectAiCallRequestKind;
	openaiApiKey?: string;
	falApiKey?: string;
	temperature: number;
	lowQuality?: boolean;
	onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}): Promise<string | null> {
	const {
		systemPrompt,
		userPrompt,
		provider,
		traceGroupId,
		requestKind,
		openaiApiKey,
		falApiKey,
		temperature,
		lowQuality = false,
		onLog,
	} = params;
	const finalPrompt = `${systemPrompt}\n\nUSER REQUEST:\n${userPrompt}`;

	async function emitLog(entry: TextGenerationLogEntry) {
		if (!onLog) return;
		try {
			await onLog(entry);
		} catch {
			// Logging should not break generation.
		}
	}

	if (provider === "fal") {
		if (!falApiKey) {
			throw new Error("FAL_KEY manquante pour la décomposition des scènes");
		}

		fal.config({ credentials: falApiKey });
		const startedAt = new Date();
		try {
			const result = await fal.subscribe("fal-ai/any-llm", {
				input: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
			});
			const finishedAt = new Date();
			const output = result.data as FalAnyLLMResponse;
			const responseText =
				output.output ?? output.text ?? output.response ?? null;
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model: FAL_TEXT_MODEL,
				status: "success",
				inputTokens: null,
				outputTokens: null,
				totalTokens: null,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
				responsePayload:
					result.data && typeof result.data === "object"
						? (result.data as Record<string, unknown>)
						: null,
				responseText,
				errorMessage: null,
				metadata: {
					responseSource: responseText ? "fal-any-llm" : "empty",
				},
			});
			return responseText;
		} catch (error) {
			const finishedAt = new Date();
			await emitLog({
				traceGroupId,
				step: "decompose",
				requestKind,
				provider,
				model: FAL_TEXT_MODEL,
				status: "error",
				inputTokens: null,
				outputTokens: null,
				totalTokens: null,
				latencyMs: finishedAt.getTime() - startedAt.getTime(),
				startedAt: startedAt.toISOString(),
				finishedAt: finishedAt.toISOString(),
				systemPrompt,
				userPrompt,
				finalPrompt,
				requestPayload: {
					model: FAL_TEXT_MODEL,
					prompt: finalPrompt,
					temperature,
				},
				responsePayload: null,
				responseText: null,
				errorMessage: error instanceof Error ? error.message : "Unknown error",
				metadata: {},
			});
			throw error;
		}
	}

	if (!openaiApiKey) {
		throw new Error(
			"OPENAI_API_KEY manquante pour la décomposition des scènes",
		);
	}

	const openai = new OpenAI({ apiKey: openaiApiKey });
	const model = lowQuality ? "gpt-4o-mini" : "gpt-4o";
	const startedAt = new Date();
	try {
		const response = await openai.chat.completions.create({
			model,
			temperature,
			response_format: { type: "json_object" },
			messages: [
				{ role: "system", content: systemPrompt },
				{ role: "user", content: userPrompt },
			],
		});
		const finishedAt = new Date();
		const responseText = response.choices[0]?.message?.content ?? null;
		await emitLog({
			traceGroupId,
			step: "decompose",
			requestKind,
			provider,
			model,
			status: "success",
			inputTokens: response.usage?.prompt_tokens ?? null,
			outputTokens: response.usage?.completion_tokens ?? null,
			totalTokens: response.usage?.total_tokens ?? null,
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt,
			requestPayload: {
				model,
				temperature,
				response_format: { type: "json_object" },
				messages: [
					{ role: "system", content: systemPrompt },
					{ role: "user", content: userPrompt },
				],
			},
			responsePayload: {
				id: response.id,
				model: response.model,
				usage: response.usage ?? null,
				finishReason: response.choices[0]?.finish_reason ?? null,
			},
			responseText,
			errorMessage: null,
			metadata: {},
		});
		return responseText;
	} catch (error) {
		const finishedAt = new Date();
		await emitLog({
			traceGroupId,
			step: "decompose",
			requestKind,
			provider,
			model,
			status: "error",
			inputTokens: null,
			outputTokens: null,
			totalTokens: null,
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt,
			requestPayload: {
				model,
				temperature,
				response_format: { type: "json_object" },
				messages: [
					{ role: "system", content: systemPrompt },
					{ role: "user", content: userPrompt },
				],
			},
			responsePayload: null,
			responseText: null,
			errorMessage: error instanceof Error ? error.message : "Unknown error",
			metadata: {},
		});
		throw error;
	}
}

interface DecomposePromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	sceneBriefs?: StoryboardSceneBrief[];
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

interface StoryboardPromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

async function resolveCreativeDirectionPlan(params: StoryboardPromptOptions) {
	const {
		prompt,
		template,
		sceneCount,
		targetDurationSeconds,
		language,
		character,
		tone,
		visualStyle,
		audioMode,
		keepSourceAudioWhenAvailable = false,
		subtitleEnabled = true,
		ambienceTrackId,
		provider,
		openaiApiKey,
		falApiKey,
		lowQuality = false,
		traceGroupId = randomUUID(),
		onTextGenerationLog,
	} = params;
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const style = [
		VIDEO_TEMPLATE_STYLES[template],
		VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
	]
		.filter(Boolean)
		.join(", ");
	const continuityPack = buildPromptContinuityPackFromRules(
		prompt,
		normalizedVisualStyle,
	);
	const plannedScenes = resolveScenePlanFromRules(
		prompt,
		normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
	);
	const outputSettingsInstruction = buildOutputSettingsInstruction({
		plannedScenes,
		targetDurationSeconds,
		audioMode,
		subtitleEnabled,
		keepSourceAudioWhenAvailable,
		ambienceTrackId,
	});
	const emotionalVisualInstruction = buildEmotionalVisualInstruction({
		audioMode,
		subtitleEnabled,
		tone,
	});
	const storyboardLanguageInstruction =
		buildStoryboardLanguageInstruction(language);
	const resolvedSceneCount = plannedScenes.length;

	const creativeDirectionSystemPrompt = `You are a sharp TikTok creative director.

Your job is to create the locked film plan.
Do NOT write narration, image prompts, or video prompts.
Do NOT let the selected type replace the user's story.

Selected type: ${normalizedVisualStyle}
Style hint: ${style}
Scene count: ${resolvedSceneCount}
${outputSettingsInstruction}
${emotionalVisualInstruction}
${storyboardLanguageInstruction}
Target scene durations and rough roles:
${plannedScenes
	.map(
		(scene) =>
			`- Scene ${scene.order}: ${scene.duration}s, intent=${scene.intent}, baseline role=${scene.goal}`,
	)
	.join("\n")}

Rules:
- The user's prompt has priority over all style defaults.
- Use the selected type only as filming grammar.
- Do not invent a different final reveal.
- Do not add category tropes unless the user asked for them.
- Extract concrete must-preserve details: place, object, character, mood, reveal, transformation, and specific sequence.
- Build exactly ${resolvedSceneCount} scene briefs.
- Each scene brief must preserve one concrete beat from the user's prompt when possible.
- Each scene brief should read like a filmable beat, not a vague summary.
- When the user's prompt contains people, relationships, blocking, or emotion, mention who is there, what visibly happens, and what changes in that moment.
- Prefer "father and son step outside and see Vesuvius erupt behind fleeing neighbors" over "they discover the eruption".
- Prefer "the grandmother cannot keep up, the family must say goodbye in the burning street" over "emotional farewell".
- If the user clearly mentions vulnerable people, family separation, abandonment, fear, or loss, preserve those human stakes as written. Do not reduce a people-focused brief to only empty streets or props.
- The final scene must land the user's real payoff, not a generic category payoff.
- Keep everything concise and useful for the next prompter call.

Return valid JSON only with:
{
  "coreIdea": string,
  "visualIdentity": string,
  "mustPreserve": string[],
  "mainReveal": string,
  "progression": string[],
  "doNotAdd": string[],
  "typeUse": string,
  "tiktokHook": string,
  "videoTitle": string (short TikTok-style video title, max 6 words, punchy and specific to the user's content — NOT a generic category label),
  "scenes": [
    {
      "order": number,
      "duration": 5 | 7 | 10,
      "storyboardBrief": string,
      "goal": string,
      "intent": "hook" | "setup" | "development" | "escalation" | "reveal" | "climax" | "payoff",
      "energy": string,
      "ambience": string,
      "userBeat": string,
      "visualBeat": string,
      "reveal": string,
      "forbidden": string[]
    }
  ]
}`;

	const creativeDirectionRaw = await generateJsonText({
		systemPrompt: creativeDirectionSystemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		temperature: 0.6,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	const parsedCreativeDirection =
		tryParseJson<ParsedCreativeDirection>(creativeDirectionRaw);
	const directorScenePlan = normalizeDirectorScenePlan(
		parsedCreativeDirection,
		plannedScenes,
	);
	const creativeDirection = {
		...normalizeCreativeDirection(parsedCreativeDirection),
		scenes: directorScenePlan,
	};

	return {
		traceGroupId,
		style,
		continuityPack,
		plannedScenes,
		directorScenePlan,
		creativeDirection,
		creativeDirectionPrompt:
			formatCreativeDirectionForPrompt(creativeDirection),
		outputSettingsInstruction,
		emotionalVisualInstruction,
		normalizedVisualStyle,
		characterInstruction: buildCharacterInstructionFromRules(
			prompt,
			character,
			tone,
		),
	};
}

export async function generateStoryboardPrompt(
	params: StoryboardPromptOptions,
): Promise<{
	scenes: StoryboardSceneBrief[];
	traceGroupId: string;
	videoTitle: string | null;
}> {
	const plan = await resolveCreativeDirectionPlan(params);
	return {
		traceGroupId: plan.traceGroupId,
		videoTitle: plan.creativeDirection.videoTitle || null,
		scenes: plan.directorScenePlan.map((scene) => ({
			id: randomUUID(),
			order: scene.order,
			duration: scene.duration,
			brief: scene.storyboardBrief,
			userBeat: scene.userBeat || undefined,
			visualBeat: scene.visualBeat || undefined,
			reveal: scene.reveal || undefined,
			mustPreserve: [
				scene.userBeat,
				scene.visualBeat,
				scene.reveal,
				...plan.creativeDirection.mustPreserve,
			]
				.map((item) => item?.trim().replace(/\s+/g, " "))
				.filter((item): item is string => Boolean(item))
				.filter((item, index, array) => array.indexOf(item) === index)
				.slice(0, 8),
			forbidden: scene.forbidden.length ? scene.forbidden : undefined,
		})),
	};
}

export async function decomposePrompt({
	prompt,
	template,
	sceneCount,
	targetDurationSeconds,
	sceneBriefs,
	language,
	character,
	tone,
	visualStyle,
	audioMode,
	keepSourceAudioWhenAvailable = false,
	subtitleEnabled = true,
	ambienceTrackId,
	cast = [],
	continuity = null,
	provider,
	openaiApiKey,
	falApiKey,
	fakeData,
	lowQuality = false,
	traceGroupId = randomUUID(),
	onTextGenerationLog,
}: DecomposePromptOptions): Promise<DecomposeResult> {
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const langInstruction = RULE_LANGUAGE_INSTRUCTION[language];
	const toneInstruction = RULE_TONE_INSTRUCTION[tone];
	const audioModeInstruction = RULE_AUDIO_MODE_INSTRUCTION[audioMode];
	const presetInstruction = RULE_PRESET_INSTRUCTION[normalizedVisualStyle];
	const manualStoryboardPlan = resolveManualStoryboardPlan(sceneBriefs);
	const creativePlan = manualStoryboardPlan
		? null
		: await resolveCreativeDirectionPlan({
				prompt,
				template,
				sceneCount,
				targetDurationSeconds,
				language,
				character,
				tone,
				visualStyle,
				audioMode,
				keepSourceAudioWhenAvailable,
				subtitleEnabled,
				ambienceTrackId,
				provider,
				openaiApiKey,
				falApiKey,
				lowQuality,
				traceGroupId,
				onTextGenerationLog,
			});
	const plannedScenes =
		manualStoryboardPlan ?? creativePlan?.plannedScenes ?? [];
	const manualStoryboardInstruction =
		formatManualStoryboardInstruction(sceneBriefs);
	const projectBibleInstruction = formatProjectBibleInstruction({
		cast,
		continuity,
	});
	const style =
		creativePlan?.style ??
		[
			VIDEO_TEMPLATE_STYLES[template],
			VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
		]
			.filter(Boolean)
			.join(", ");
	const continuityPack =
		creativePlan?.continuityPack ??
		buildPromptContinuityPackFromRules(prompt, normalizedVisualStyle);
	const characterInstruction =
		creativePlan?.characterInstruction ??
		buildCharacterInstructionFromRules(prompt, character, tone);
	const outputSettingsInstruction =
		creativePlan?.outputSettingsInstruction ??
		buildOutputSettingsInstruction({
			plannedScenes,
			targetDurationSeconds,
			audioMode,
			subtitleEnabled,
			keepSourceAudioWhenAvailable,
			ambienceTrackId,
		});
	const emotionalVisualInstruction =
		creativePlan?.emotionalVisualInstruction ??
		buildEmotionalVisualInstruction({
			audioMode,
			subtitleEnabled,
			tone,
		});

	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 1000));
		const fakeScenes = buildFakeDecompositionFromFallbacks({
			prompt,
			style,
			plannedScenes: plannedScenes,
			visualStyle: normalizedVisualStyle,
		}).map((scene) => ({
			...scene,
			narration: enforceNarrationCharacterLimit({
				narration: scene.narration,
				duration: scene.duration,
				language,
			}),
		}));
		const fakePackages = finalizeScenePromptPackages(
			fakeScenes.map((scene, index) => ({
				narration: scene.narration,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(plannedScenes[index]?.goal),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					plannedScenes[index]?.intent,
				),
				goal: plannedScenes[index]?.goal,
				intent: plannedScenes[index]?.intent,
				energy: plannedScenes[index]?.energy,
				ambience: plannedScenes[index]?.ambience,
			})),
			{
				style,
				character,
				cast,
				continuity,
				visualStyle,
				sourcePrompt: prompt,
				continuityTemplate: continuityPack.videoTemplate,
			},
		);
		return {
			scenes: fakeScenes.map((scene, index) => ({
				...scene,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(plannedScenes[index]?.goal),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					plannedScenes[index]?.intent,
				),
				imagePrompt: fakePackages[index]?.imagePrompt ?? scene.imagePrompt,
				videoPrompt: fakePackages[index]?.videoPrompt ?? scene.videoPrompt,
				promptQualityScore: fakePackages[index]?.promptQualityScore ?? null,
				promptQualityWarnings:
					fakePackages[index]?.promptQualityWarnings ?? null,
				promptRepairApplied: fakePackages[index]?.promptRepairApplied ?? null,
			})),
		};
	}

	const resolvedSceneCount = plannedScenes.length;
	const avgWordLen = language === "fr" ? 5.5 : 4.5;
	const narrationLengthInstruction = `NARRATION LENGTH — TARGET RANGE + HARD LIMIT (count characters including spaces before submitting):
${plannedScenes
	.map((scene) => {
		const range = getNarrationCharacterTargetRange(scene.duration, language);
		const approxWords = Math.round(range.ideal / avgWordLen);
		return `- Scene ${scene.order} (${scene.duration}s): target ${range.min}-${range.ideal} characters, hard max ${range.max} (~${approxWords} words)`;
	})
	.join("\n")}
Audio and subtitle settings do not change these targets: keep the narration text useful as planning metadata even when it is not rendered.
If your narration is under the target range, add one concrete visual or tension detail.
If your narration is over the hard max: cut sentences, not characters. Remove the least essential clause. Do not rephrase — shorten.`;
	const narrationDeliveryInstruction = subtitleEnabled
		? `NARRATION DELIVERY:
- Narration text may be used for voice-over or subtitles.
- Still make every scene understandable from the image and motion alone.`
		: `NARRATION DELIVERY:
- Subtitles are disabled, so narration text is internal planning metadata unless voice-over is enabled.
- Do not make the story depend on captions, title cards, readable signs, or on-screen writing.
- Put essential meaning into visible action, objects, expressions, composition, and camera movement.`;
	const atmosphericNarrationHint = [
		"pov",
		"dreamcore",
		"liminal",
		"weirdcore",
		"analog_horror",
		"archive_vhs",
		"ps2",
		"disposable_film",
	].includes(normalizedVisualStyle)
		? "ATMOSPHERIC NARRATION: Write 1–2 compact lines within the target range. Visceral and felt, not explained. No padding, no context-setting prose."
		: "";
	const narrativeStructureInstruction = usesNarrativeArcFromRules(
		normalizedVisualStyle,
	)
		? `STRUCTURE:
CAUSE -> MECHANISM -> CONSEQUENCE`
		: `STRUCTURE:
ATMOSPHERE -> SPATIAL DETAIL -> EMOTIONAL SHIFT`;
	const toneSpecificNarrationRules =
		tone === "serious" || tone === "dramatic"
			? usesNarrativeArcFromRules(normalizedVisualStyle)
				? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- For historical topics, avoid vague abstract decline language; use specific actors, places, institutions, and mechanisms`
				: `If tone is serious or dramatic:
- No modern references unless the user's prompt explicitly asks for them
- Stay grounded in concrete sensory detail
- For atmospheric presets, prefer visual precision and emotional coherence over explanation`
			: "";
	const styleTighteningRules = (() => {
		switch (normalizedVisualStyle) {
			case "science":
				return `If the preset is science:
- Every scene must unlock a visible mechanism, symptom, reaction, or consequence
- Avoid vague "the body reacts" or "science explains" phrasing
- Prefer concrete verbs, material changes, or body-state shifts over wonder language`;
			case "documentary":
				return `If the preset is documentary:
- The hook should start from a visible real-world oddity, gesture, tool, material, place, or proof
- Do not romanticize the subject too early
- Avoid lines about passion, beauty, craftsmanship, calm, or meaning unless they are earned by a concrete process beat
- Prefer tactile verbs and visible actions over admiration`;
			case "what_if":
				return `If the preset is what_if:
- Scene 1 must expose the changed premise immediately
- Each next scene should show one new visible consequence of that divergence
- Do not hide the alternate reality behind slow explanation`;
			case "mashup":
				return `If the preset is mashup:
- Scene 1 must make the crossover readable in one glance
- Keep one dominant collision of worlds, eras, or symbols per scene
- Avoid stacking multiple mashup ideas in the same beat`;
			case "absurd":
				return `If the preset is absurd:
- Keep the joke compact and visually legible
- Use one absurd contradiction or reaction per scene
- Avoid random nonsense and long setup lines`;
			case "dreamcore":
				return `If the preset is dreamcore:
- Favor empty or near-empty spaces, soft nostalgia, and emotionally strange stillness
- Avoid turning the mood into explicit horror
- Keep the narration light and image-first`;
			case "liminal":
				return `If the preset is liminal:
- Favor transitional architecture, silence, and familiarity gone slightly wrong
- Avoid loud reveals or busy scene descriptions
- Keep the wording sparse, precise, and eerie`;
			case "weirdcore":
				return `If the preset is weirdcore:
- Use one coherent broken-logic detail per scene
- Keep the weirdness readable, not muddy
- Favor odd signs, rules, or childlike wrongness over generic chaos`;
			case "analog_horror":
				return `If the preset is analog_horror:
- Treat each scene like degraded evidence
- Reveal one new anomaly, clue, or implied threat at a time
- Avoid gore-forward writing or glossy cinematic beauty`;
			case "archive_vhs":
				return `If the preset is archive_vhs:
- Treat the video like recovered footage or a dated recording
- Keep the documentary credibility strong
- Favor clue, record, timestamp, or broadcast logic over pure atmosphere`;
			case "ps2":
				return `If the preset is ps2:
- Make the world feel like a forgotten playable level
- Favor low-poly emptiness, fog, and simple memorable landmarks
- Avoid ultra-realistic or modern-polish language`;
			case "disposable_film":
				return `If the preset is disposable_film:
- Keep the feeling candid, flash-lit, imperfect, and lived-in
- Favor real moments over polished compositions
- Avoid luxury-ad language or over-controlled staging`;
			case "editorial":
				return `If the preset is editorial:
- Keep every scene intentionally styled and composed
- Favor silhouette, light, fabric, texture, attitude, or gesture as the dominant beat
- Avoid generic documentary phrasing and stock-photo wording`;
			default:
				return "";
		}
	})();
	const expectedSceneSignalFieldsInstruction =
		buildExpectedSceneSignalFieldsInstruction(normalizedVisualStyle);

	const directorScenePlan =
		creativePlan?.directorScenePlan ??
		plannedScenes.map((scene) => ({
			...scene,
			storyboardBrief: scene.goal,
			userBeat: "",
			visualBeat: "",
			reveal: "",
			forbidden: [],
		}));
	const creativeDirection =
		creativePlan?.creativeDirection ??
		({
			...normalizeCreativeDirection(undefined),
			scenes: directorScenePlan,
		} as Required<ParsedCreativeDirection>);
	const creativeDirectionPrompt =
		creativePlan?.creativeDirectionPrompt ??
		formatCreativeDirectionForPrompt(creativeDirection);
	const directorPlanInstructions = directorScenePlan
		.map(
			(scene) =>
				`- Scene ${scene.order}: ${scene.goal}; locked user beat=${scene.userBeat || "none"}; visual beat=${scene.visualBeat || scene.goal}; reveal=${scene.reveal || scene.goal}; duration ${scene.duration}s; intent=${scene.intent}; energy=${scene.energy}; ambience=${scene.ambience}; forbidden=${scene.forbidden.join("; ") || "None"}`,
		)
		.join("\n");

	const systemPrompt = `You are a French short-form video scriptwriter and director specialized in viral TikTok/Reels content.

VISUAL STYLE: ${style}
${langInstruction}

${toneInstruction}

${audioModeInstruction}

${outputSettingsInstruction}

${emotionalVisualInstruction}

${manualStoryboardInstruction}

${projectBibleInstruction}

${presetInstruction}

${creativeDirectionPrompt}

CRITICAL CREATIVE PRIORITY:
- The creative direction bible and the user's original prompt beat category defaults.
- Do not replace the user's story with generic ${normalizedVisualStyle} tropes.
- Every scene should preserve at least one concrete user-specific detail when available.
- If the user asks for emotion, vulnerable people, abandonment, separation, or loss, preserve those details in the scene action and blocking, not only through atmosphere.
- The selected type should guide filming grammar, pacing, and mood only.
- Do not add a competing reveal, monster, object, location, or character that steals focus from the user's idea.

${characterInstruction}

TYPE-SPECIFIC DIRECTION:
- ${getPlanningBiasInstructionFromRules(normalizedVisualStyle)}
- Continuity focus: ${continuityPack.continuityFocus}
- Required elements: ${continuityPack.requiredElements.join("; ")}
- Forbidden elements: ${continuityPack.forbiddenElements.join("; ")}

---

STEP 1 — NARRATIVE ARC:
- Follow this exact scene plan:
${directorPlanInstructions}
- Respect the target duration for each scene
- Do not change the story, order, reveal, or payoff from the locked plan
- Each scene's locked user beat must appear in that scene's narration or media prompts when it is not "none"
- The final scene must resolve the locked final reveal from the director plan, even if there is also a visual discovery before it
- Early scenes should hook fast, middle scenes should explain or escalate, final scene should land clearly
- Treat intent, energy, and ambience as mandatory directing constraints, not optional inspiration
- Keep the same world logic across scenes while letting the intensity progress

---

STEP 2 — NARRATION:
${narrationLengthInstruction}
${narrationDeliveryInstruction}
${atmosphericNarrationHint ? `\n${atmosphericNarrationHint}\n` : ""}
${RULE_NARRATION_FEW_SHOT}

${RULE_GLOBAL_NARRATION_RULES}

${RULE_SCENE_CONTINUITY_RULES}

Additional rules:
- No filler
- Each scene adds new information
- Keep it concrete and understandable
- Make the first line of scene 1 feel immediately scroll-stopping
- Prefer direct statements over intro phrases or throat-clearing
- Avoid generic openings like "Voici", "Imagine", "Dans cette scène", "On voit"
- If the topic is historical or factual, anchor scenes with named actors, places, dates, institutions, or concrete mechanisms whenever possible
- If the tone is humor, keep the joke compact and built on a real contrast, not random chaos

${narrativeStructureInstruction}

${toneSpecificNarrationRules}
${styleTighteningRules}

---

STEP 3 — SCENE KEYWORD:
- Write 1 compact visual keyword string in English
- 4 to 12 words maximum
- This is NOT a full image prompt and NOT a sentence
- Use comma-separated concrete visual elements only
- Focus on the strongest scene anchor: place, subject, decay/material/detail, or discovery
- Make the scene intent, energy, and ambience obvious through concrete nouns
- Good example: "destroyed luxury salon, decayed furniture, wet wood paneling"
- Bad example: "a cinematic image showing the main subject in a dramatic atmosphere"
- Never copy instructions, templates, or meta prompt language
- No camera directions
- No full action sentence
- No style string
- No quotation marks

STEP 4 — STRUCTURED VISUAL FIELDS:
- visualSubject: 3 to 10 words, English, the dominant thing the viewer should see first
- discoveryPoint: 3 to 12 words, English, the specific clue / reveal / anomaly that makes this scene worth watching
- motionBeat: 4 to 12 words, English, one concise filmable move or reveal beat
- locationAnchor: 3 to 12 words, English, the exact place or sub-space keeping scene continuity grounded
- transitionType: choose exactly one of: enter, approach, observe, discover, escalate, reveal, payoff
- Keep all five fields compact and concrete
- No full sentences, no meta instructions, no style prose
${expectedSceneSignalFieldsInstruction}

STEP 5 — FINAL MEDIA PROMPTS:
- imagePrompt: write a complete English prompt for the still image generator.
  It must include the scene-specific place, subject, reveal/detail, mood, and visual readability.
  It must preserve the creative bible's relevant must-preserve detail.
  It must NOT be a generic style prompt.
  It must not ask for captions, title cards, subtitles, UI overlays, or readable text unless the user's prompt explicitly requested visible writing.
- videoPrompt: write a complete English prompt for the image-to-video model.
  It should focus on one filmable camera move or action beat.
  It must preserve the same scene-specific reveal/detail as the imagePrompt.
  Keep it motion-first and concise; do not overload it with full lighting/material style lists.
- Do not let the type write the story. For example, POV means first-person filming grammar, not mandatory flashlight/door/monster content unless the user asked for those.

---

OUTPUT RULES:
- Return valid JSON only
- Each scene must include: order, narration, sceneKeyword, visualSubject, discoveryPoint, motionBeat, locationAnchor, transitionType, sceneSignals, imagePrompt, videoPrompt, duration
- Avoid repeating the same wording across scenes
- Before finalizing, self-check that every scene has a distinct purpose, distinct visual beat, distinct narration beat, distinct sceneKeyword, distinct discoveryPoint, distinct imagePrompt, and distinct videoPrompt

Return JSON with ${resolvedSceneCount} scenes.`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		temperature: 0.7,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	if (!raw) return { scenes: [], userError: "No response" };

	let parsed = tryParseJson<ParsedDecomposeResponse>(raw);
	if (!parsed) {
		const retryRaw = await generateJsonText({
			systemPrompt,
			userPrompt: `Prompt: ${prompt}

Return strictly valid JSON. Do not add markdown fences, commentary, or any text before or after the JSON object.`,
			provider,
			traceGroupId,
			requestKind: "json_retry",
			openaiApiKey,
			falApiKey,
			temperature: 0.3,
			lowQuality,
			onLog: onTextGenerationLog,
		});
		parsed = tryParseJson<ParsedDecomposeResponse>(retryRaw);
	}

	if (!parsed) {
		const fallbackScenes = buildFakeDecompositionFromFallbacks({
			prompt,
			style,
			plannedScenes: directorScenePlan,
			visualStyle: normalizedVisualStyle,
		}).map((scene) => ({
			...scene,
			narration: enforceNarrationCharacterLimit({
				narration: scene.narration,
				duration: scene.duration,
				language,
			}),
		}));
		const fallbackPackages = finalizeScenePromptPackages(
			fallbackScenes.map((scene, index) => ({
				narration: scene.narration,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(
					directorScenePlan[index]?.goal,
				),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					directorScenePlan[index]?.intent,
				),
				goal: directorScenePlan[index]?.goal,
				intent: directorScenePlan[index]?.intent,
				energy: directorScenePlan[index]?.energy,
				ambience: directorScenePlan[index]?.ambience,
			})),
			{
				style,
				character,
				visualStyle,
				sourcePrompt: prompt,
				continuityTemplate: continuityPack.videoTemplate,
			},
		);
		return {
			scenes: fallbackScenes.map((scene, index) => ({
				...scene,
				sceneKeyword: normalizeCompactPromptField(scene.imagePrompt),
				visualSubject: normalizeCompactPromptField(scene.imagePrompt),
				discoveryPoint: normalizeCompactPromptField(
					directorScenePlan[index]?.goal,
				),
				motionBeat: normalizeCompactPromptField(scene.videoPrompt),
				locationAnchor: normalizeCompactPromptField(scene.imagePrompt),
				transitionType: normalizeTransitionType(
					null,
					directorScenePlan[index]?.intent,
				),
				imagePrompt: fallbackPackages[index]?.imagePrompt ?? scene.imagePrompt,
				videoPrompt: fallbackPackages[index]?.videoPrompt ?? scene.videoPrompt,
				promptQualityScore: fallbackPackages[index]?.promptQualityScore ?? null,
				promptQualityWarnings:
					fallbackPackages[index]?.promptQualityWarnings ?? null,
				promptRepairApplied:
					fallbackPackages[index]?.promptRepairApplied ?? null,
			})),
		};
	}

	const sceneBlueprints = directorScenePlan.map((plannedScene, index) => {
		const s = parsed.scenes?.[index];
		const fallbackScene = buildFallbackSceneContentFromFallbacks(
			prompt,
			plannedScene,
			style,
			normalizedVisualStyle,
		);
		const sceneContinuityContext = buildSceneContinuityContext(
			plannedScenes,
			index,
			normalizedVisualStyle,
		);
		const order = typeof s?.order === "number" ? s.order : plannedScene.order;
		const duration: 5 | 7 | 10 =
			s?.duration === 5 || s?.duration === 7 || s?.duration === 10
				? s.duration
				: plannedScene.duration;
		const useFallbackForQuality = violatesTypeQualityFromValidation(
			normalizedVisualStyle,
			s,
		);
		const narration = enforceNarrationCharacterLimit({
			narration: useFallbackForQuality
				? fallbackScene.narration
				: (normalizeSceneNarrationFromValidation(s?.narration) ??
					fallbackScene.narration),
			duration,
			language,
		});
		const selectedSceneKeyword = useFallbackForQuality
			? normalizeCompactPromptField(fallbackScene.imagePrompt)
			: (normalizeSceneKeywordFromValidation(s?.sceneKeyword) ??
				normalizeSceneKeywordFromValidation(s?.imagePrompt) ??
				normalizeCompactPromptField(fallbackScene.imagePrompt));
		return {
			id: randomUUID(),
			order,
			storyboardSceneId: sceneBriefs?.[index]?.id ?? null,
			characterIds: sceneBriefs?.[index]?.characterIds ?? [],
			narration,
			sceneKeyword: selectedSceneKeyword,
			visualSubject: normalizeCompactPromptField(
				s?.visualSubject,
				selectedSceneKeyword,
			),
			discoveryPoint: normalizeCompactPromptField(
				s?.discoveryPoint,
				plannedScene.goal,
			),
			motionBeat: normalizeCompactPromptField(
				s?.motionBeat,
				plannedScene.intent,
			),
			locationAnchor: normalizeCompactPromptField(
				s?.locationAnchor,
				selectedSceneKeyword,
			),
			transitionType: normalizeTransitionType(
				s?.transitionType,
				plannedScene.intent,
			),
			sceneSignals: deriveSceneSignals({
				narration,
				sceneKeyword: selectedSceneKeyword,
				visualSubject: normalizeCompactPromptField(
					s?.visualSubject,
					selectedSceneKeyword,
				),
				discoveryPoint: normalizeCompactPromptField(
					s?.discoveryPoint,
					plannedScene.goal,
				),
				motionBeat: normalizeCompactPromptField(
					s?.motionBeat,
					plannedScene.intent,
				),
				locationAnchor: normalizeCompactPromptField(
					s?.locationAnchor,
					selectedSceneKeyword,
				),
				transitionType: normalizeTransitionType(
					s?.transitionType,
					plannedScene.intent,
				),
				sceneSignals: normalizeSceneSignals(s?.sceneSignals),
				goal: plannedScene.goal,
				intent: plannedScene.intent,
				energy: plannedScene.energy,
				ambience: plannedScene.ambience,
				sourcePrompt: prompt,
				visualStyle,
			}),
			goal: plannedScene.goal,
			intent: plannedScene.intent,
			energy: plannedScene.energy,
			ambience: plannedScene.ambience,
			imagePrompt: useFallbackForQuality
				? null
				: normalizeMediaPrompt(s?.imagePrompt),
			videoPrompt: useFallbackForQuality
				? null
				: normalizeMediaPrompt(s?.videoPrompt),
			duration,
			sceneContinuityContext,
		};
	});

	const promptPackages = finalizeScenePromptPackages(
		sceneBlueprints.map((scene) => ({
			narration: scene.narration,
			sceneKeyword: scene.sceneKeyword,
			visualSubject: scene.visualSubject,
			discoveryPoint: scene.discoveryPoint,
			motionBeat: scene.motionBeat,
			locationAnchor: scene.locationAnchor,
			transitionType: scene.transitionType,
			sceneSignals: scene.sceneSignals,
			imagePrompt: scene.imagePrompt,
			videoPrompt: scene.videoPrompt,
			goal: scene.goal,
			intent: scene.intent,
			energy: scene.energy,
			ambience: scene.ambience,
		})),
		{
			style,
			character,
			cast,
			continuity,
			visualStyle,
			sourcePrompt: prompt,
			continuityTemplate: continuityPack.videoTemplate,
		},
	);

	const scenes: DecomposedScene[] = sceneBlueprints.map((scene, index) => ({
		id: scene.id,
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId ?? null,
		characterIds: sceneBriefs?.[index]?.characterIds ?? [],
		narration: scene.narration,
		sceneKeyword: scene.sceneKeyword,
		visualSubject: scene.visualSubject,
		discoveryPoint: scene.discoveryPoint,
		motionBeat: scene.motionBeat,
		locationAnchor: scene.locationAnchor,
		transitionType: scene.transitionType,
		sceneSignals: scene.sceneSignals,
		imagePrompt:
			promptPackages[index]?.imagePrompt ??
			buildImagePromptFromScene(scene, {
				style,
				character,
				cast,
				continuity,
				sceneCharacterIds: sceneBriefs?.[index]?.characterIds ?? [],
				visualStyle,
				sourcePrompt: `${prompt}. ${scene.sceneContinuityContext}`,
			}),
		videoPrompt:
			promptPackages[index]?.videoPrompt ??
			buildVideoPromptFromScene(scene, {
				cast,
				continuity,
				sceneCharacterIds: sceneBriefs?.[index]?.characterIds ?? [],
				visualStyle: normalizedVisualStyle,
				sourcePrompt: `${prompt}. ${scene.sceneContinuityContext}`,
				continuityTemplate: continuityPack.videoTemplate,
			}),
		duration: scene.duration,
		promptQualityScore: promptPackages[index]?.promptQualityScore ?? null,
		promptQualityWarnings: promptPackages[index]?.promptQualityWarnings ?? null,
		promptRepairApplied: promptPackages[index]?.promptRepairApplied ?? null,
	}));

	return { scenes };
}
