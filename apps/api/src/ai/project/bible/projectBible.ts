import type {
	ProjectBriefAnalysis,
	ProjectCharacterProfile,
	ProjectLanguage,
	ProjectSceneDirective,
	StoryboardSceneBrief,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import { isFakeMode } from "../decompose/dev/fakeData";
import { tryParseJson } from "../decompose/utils/json";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import {
	buildCombinedBiblePrompt,
	buildFallbackBible,
	type ProjectBibleResult,
} from "./projectBiblePrompts";
import {
	applySceneCharacterExclusions,
	buildNormalizedContinuity,
	buildSceneContract,
	finalizeSceneDirective,
	findSceneDirective,
	inferCharacterIdsFromSceneText,
	inferLocationIdFromScene,
	normalizeCharacterProfile,
	normalizeKey,
	normalizeSceneDirective,
	normalizeText,
	type ParsedBibleResponse,
	remapSceneDirectives,
} from "./projectBibleUtils";

function lookupStoryboardScene(
	scenes: StoryboardSceneBrief[],
	normalizedId: string | null,
	order: number,
	fallback?: StoryboardSceneBrief,
): StoryboardSceneBrief {
	return (
		scenes.find((s) => (normalizedId && s.id === normalizedId) || s.order === order) ??
		scenes[order - 1] ??
		fallback ??
		scenes[0]!
	);
}

export async function generateProjectBible(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	template: VideoTemplate;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	character: VideoCharacter;
	briefAnalysis?: ProjectBriefAnalysis | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	fakeData?: string;
	traceGroupId: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}): Promise<ProjectBibleResult> {
	const fallback = buildFallbackBible({
		storyboardScenes: params.storyboardScenes,
	});
	if (params.storyboardScenes.length === 0) {
		return fallback;
	}
	if (isFakeMode(params.fakeData)) {
		return fallback;
	}

	const { systemPrompt, userPrompt } = buildCombinedBiblePrompt(params);

	try {
		const raw = await generateJsonText({
			systemPrompt,
			userPrompt,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "visual_bible",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			anthropicApiKey: params.anthropicApiKey,
			temperature: 0.2,
			tier: "quality",
			onLog: params.onTextGenerationLog,
		});
		const parsed = tryParseJson<ParsedBibleResponse>(raw);
		if (!parsed) {
			throw new Error("invalid_global_bible_json");
		}

		const usedIds = new Set<string>();
		const casting = (parsed.casting ?? [])
			.map((character) => normalizeCharacterProfile(character, usedIds))
			.filter((character): character is ProjectCharacterProfile =>
				Boolean(character),
			)
			.slice(0, 8);
		const normalizedContinuity = buildNormalizedContinuity(
			parsed.continuity,
			fallback.continuity,
		);
		const locationIdMap = new Map<string, string>();
		for (const location of normalizedContinuity?.locations ?? []) {
			for (const candidate of [location.id, location.label, location.kind]) {
				const key = normalizeKey(candidate);
				if (key && !locationIdMap.has(key)) {
					locationIdMap.set(key, location.id);
				}
			}
		}
		const effectiveCast = casting.length > 0 ? casting : fallback.casting;
		const fallbackScene = params.storyboardScenes[0];
		if (!fallbackScene) {
			return fallback;
		}

		const parsedSceneDirectives = (parsed.scenes ?? [])
			.map((scene) =>
				normalizeSceneDirective({
					scene,
					casting: effectiveCast,
					locationIdMap,
					fallbackLocationId: inferLocationIdFromScene({
						scene: lookupStoryboardScene(
							params.storyboardScenes,
							normalizeText(scene.id),
							scene.order ?? 1,
							fallbackScene,
						),
						locations: normalizedContinuity?.locations ?? [],
					}),
				}),
			)
			.filter((directive): directive is ProjectSceneDirective => Boolean(directive));

		const remappedSceneDirectives = remapSceneDirectives({
			directives: parsedSceneDirectives,
			storyboardScenes: params.storyboardScenes,
		});

		const effectiveSceneDirectives = remappedSceneDirectives.flatMap((directive) => {
			const scene = lookupStoryboardScene(
				params.storyboardScenes,
				normalizeText(directive.storyboardSceneId),
				directive.sceneOrder,
			);
			if (!scene) return [];
			return [finalizeSceneDirective({ directive, scene, casting: effectiveCast, continuity: normalizedContinuity })];
		});

		const scenesWithContracts = params.storyboardScenes.map((scene, index) => {
			const directive = findSceneDirective({ directives: effectiveSceneDirectives, scene, index }) ?? null;
			const characterIds = applySceneCharacterExclusions({
				characterIds: directive?.focusCharacterIds?.length
					? directive.focusCharacterIds
					: inferCharacterIdsFromSceneText({ scene, casting: effectiveCast }),
				casting: effectiveCast,
				excludedElements: directive?.excludedElements,
			});
			const sceneWithChars = { ...scene, characterIds };
			return {
				scene: sceneWithChars,
				contract: buildSceneContract({
					scene: sceneWithChars,
					index,
					directive,
					continuity: normalizedContinuity,
					casting: effectiveCast,
					sceneCount: params.storyboardScenes.length,
				}),
			};
		});
		const effectiveScenes = scenesWithContracts.map((x) => x.scene);
		const sceneContracts = scenesWithContracts.map((x) => x.contract);

		return {
			casting: effectiveCast,
			continuity: normalizedContinuity
				? {
						...normalizedContinuity,
						sceneDirectives:
							effectiveSceneDirectives.length > 0
								? effectiveSceneDirectives
								: (fallback.continuity?.sceneDirectives ?? []),
						sceneContracts,
					}
				: fallback.continuity,
			storyboardScenes: effectiveScenes,
		};
	} catch (error) {
		console.error("[generateProjectBible] failed, returning fallback:", error);
		return fallback;
	}
}
