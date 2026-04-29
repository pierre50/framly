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
import { tryParseJson } from "../decompose/utils/helpers";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import {
	buildFallbackBible,
	buildGlobalBiblePrompt,
	buildSceneDirectivePrompt,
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
	type ParsedGlobalBibleResponse,
	type ParsedSceneDirectiveResponse,
	remapSceneDirectives,
} from "./projectBibleUtils";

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
	lowQuality?: boolean;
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

	const { systemPrompt, userPrompt } = buildGlobalBiblePrompt(params);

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
			lowQuality: params.lowQuality,
			onLog: params.onTextGenerationLog,
		});
		const parsed = tryParseJson<ParsedGlobalBibleResponse>(raw);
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
		const { systemPrompt: sceneSystemPrompt, userPrompt: sceneUserPrompt } =
			buildSceneDirectivePrompt({
				prompt: params.prompt,
				storyboardScenes: params.storyboardScenes,
				language: params.language,
				casting: effectiveCast,
				continuity: normalizedContinuity,
			});
		const rawSceneDirectives = await generateJsonText({
			systemPrompt: sceneSystemPrompt,
			userPrompt: sceneUserPrompt,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "visual_bible",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			anthropicApiKey: params.anthropicApiKey,
			temperature: 0.2,
			lowQuality: params.lowQuality,
			onLog: params.onTextGenerationLog,
		});
		const parsedSceneResponse =
			tryParseJson<ParsedSceneDirectiveResponse>(rawSceneDirectives);
		const fallbackScene = params.storyboardScenes[0];
		if (!fallbackScene) {
			return fallback;
		}
		const parsedSceneDirectives = (parsedSceneResponse?.scenes ?? [])
			.map((scene) =>
				normalizeSceneDirective({
					scene,
					casting: effectiveCast,
					locationIdMap,
					fallbackLocationId: inferLocationIdFromScene({
						scene:
							params.storyboardScenes.find(
								(item) =>
									item.id === normalizeText(scene.id) ||
									item.order === scene.order,
							) ??
							params.storyboardScenes[(scene.order ?? 1) - 1] ??
							fallbackScene,
						locations: normalizedContinuity?.locations ?? [],
					}),
				}),
			)
			.filter((directive): directive is ProjectSceneDirective =>
				Boolean(directive),
			);
		const remappedSceneDirectives = remapSceneDirectives({
			directives: parsedSceneDirectives,
			storyboardScenes: params.storyboardScenes,
		});
		const effectiveSceneDirectives = remappedSceneDirectives.flatMap(
			(directive) => {
				const scene =
					params.storyboardScenes.find(
						(item) =>
							item.id === normalizeText(directive.storyboardSceneId) ||
							item.order === directive.sceneOrder,
					) ?? params.storyboardScenes[directive.sceneOrder - 1];
				if (!scene) return [];
				return [
					finalizeSceneDirective({
						directive,
						scene,
						casting: effectiveCast,
						continuity: normalizedContinuity,
					}),
				];
			},
		);
		const effectiveScenes = params.storyboardScenes.map((scene, index) => {
			const directive = findSceneDirective({
				directives: effectiveSceneDirectives,
				scene,
				index,
			});
			const inferredFromText = inferCharacterIdsFromSceneText({
				scene,
				casting: effectiveCast,
			});
			const prioritized = directive?.focusCharacterIds?.length
				? directive.focusCharacterIds
				: inferredFromText;
			const inferred = applySceneCharacterExclusions({
				characterIds:
					prioritized.length > 0
						? prioritized
						: casting.length > 0
							? []
							: (fallback.storyboardScenes[index]?.characterIds ?? []),
				casting: effectiveCast,
				excludedElements: directive?.excludedElements,
			});

			return {
				...scene,
				characterIds: inferred,
			};
		});
		const sceneContracts = effectiveScenes.map((scene, index) =>
			buildSceneContract({
				scene,
				index,
				directive:
					findSceneDirective({
						directives: effectiveSceneDirectives,
						scene,
						index,
					}) ?? null,
				continuity: normalizedContinuity,
				casting: effectiveCast,
				sceneCount: effectiveScenes.length,
			}),
		);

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
	} catch {
		return fallback;
	}
}
