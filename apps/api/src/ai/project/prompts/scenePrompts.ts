import {
	SCENE_DURATION_OPTIONS,
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type SceneDurationOption,
} from "@framly/shared";
import {
	hasStrongRenderIdentity,
	promptHasSceneCharacterCoverage,
} from "./characterPrompting";
import {
	buildImagePromptFromScene,
	resolveImagePrompt,
} from "./imagePromptResolver";
import { findSceneContract, getSceneCastProfiles } from "./promptContext";
import {
	clampVideoPromptClauses,
	cleanPrompt,
	dedupeClauses,
	isNarrationThin,
	normalizedPromptKey,
	type ScenePromptBlueprint,
	type ScenePromptPackage,
	splitIntoClauses,
	VIDEO_PROMPT_MAX_CLAUSES,
} from "./scenePromptUtils";
import {
	buildVideoPromptFromScene,
	resolveVideoPrompt,
	VIDEO_VISUAL_OVERLOAD_PATTERN,
} from "./videoPromptResolver";
import { getViralSceneQualityWarnings } from "../decompose/viralGrammar";
export type {
	ScenePromptBlueprint,
	ScenePromptInput,
	ScenePromptPackage,
} from "./scenePromptUtils";

export {
	buildImagePromptFromScene,
	buildVideoPromptFromScene,
	resolveImagePrompt,
	resolveVideoPrompt,
};

export function finalizeScenePromptPackages(
	scenes: ScenePromptBlueprint[],
	options?: Parameters<typeof resolveImagePrompt>[1] & {
		continuityTemplate?: string | null;
		language?: ProjectLanguage;
	},
): ScenePromptPackage[] {
	const rawPackages = scenes.map((scene) => {
		const duration: SceneDurationOption = SCENE_DURATION_OPTIONS.includes(
			scene.duration as SceneDurationOption,
		)
			? (scene.duration as SceneDurationOption)
			: 5;
		return {
			imagePrompt: scene.imagePrompt
				? resolveImagePrompt(scene, options)
				: buildImagePromptFromScene(scene, options),
			videoPrompt: clampVideoPromptClauses(
				scene.videoPrompt
					? resolveVideoPrompt(scene, options)
					: buildVideoPromptFromScene(scene, options),
				duration,
			) ?? "",
		};
	});

	return scenes.map((scene, index) => {
		const imagePrompt = rawPackages[index]?.imagePrompt ?? "";
		const videoPrompt = rawPackages[index]?.videoPrompt ?? "";
		const visibleCharacters = getSceneCastProfiles({
			cast: options?.cast as ProjectCharacterProfile[] | undefined,
			continuity: options?.continuity as
				| ProjectContinuityBible
				| null
				| undefined,
			scene,
			sceneCharacterIds: scene.characterIds,
		});
		const warnings: string[] = [];
		const originalImagePrompt = cleanPrompt(scene.imagePrompt);
		const originalVideoPrompt = cleanPrompt(scene.videoPrompt);
		const imagePromptWasAdjusted =
			Boolean(originalImagePrompt) &&
			normalizedPromptKey(originalImagePrompt) !==
				normalizedPromptKey(imagePrompt);
		const videoPromptWasAdjusted =
			Boolean(originalVideoPrompt) &&
			normalizedPromptKey(originalVideoPrompt) !==
				normalizedPromptKey(videoPrompt);
		const repaired =
			(!scene.imagePrompt && Boolean(imagePrompt)) ||
			(!scene.videoPrompt && Boolean(videoPrompt)) ||
			imagePromptWasAdjusted ||
			videoPromptWasAdjusted;

		const visualOverloadCount =
			videoPrompt.match(new RegExp(VIDEO_VISUAL_OVERLOAD_PATTERN.source, "gi"))
				?.length ?? 0;
		const sceneDuration = scene.duration === 3 || scene.duration === 7 || scene.duration === 10 ? scene.duration : 5;
		const maxClauses = VIDEO_PROMPT_MAX_CLAUSES[sceneDuration];
		if (visualOverloadCount >= 3 || splitIntoClauses(videoPrompt).length > maxClauses) {
			warnings.push("video_prompt_overloaded");
		}
		const normalizedVisualStyle = normalizeVideoVisualStyle(options?.visualStyle);
		warnings.push(
			...getViralSceneQualityWarnings({
				scene: {
					...scene,
					imagePrompt,
					videoPrompt,
					duration: scene.duration ?? undefined,
				},
				index,
				sceneCount: scenes.length,
				visualStyle: normalizedVisualStyle,
				language: options?.language ?? "fr",
			}),
		);

		if (scene.sceneSignals?.contentWarning != null) {
			warnings.push("moderation_risk");
		}

		const sceneContract = findSceneContract({
			continuity: options?.continuity as
				| ProjectContinuityBible
				| null
				| undefined,
			scene,
		});
		if (
			visibleCharacters.length >= 2 &&
			!promptHasSceneCharacterCoverage({
				prompt: imagePrompt,
				characters: visibleCharacters,
			})
		) {
			warnings.push("multi_character_identity_thin");
		}
		if (
			visibleCharacters.length > 0 &&
			visibleCharacters.some((character) => !hasStrongRenderIdentity(character))
		) {
			warnings.push("render_identity_thin");
		}
		if (
			sceneContract?.foregroundCharacterIds.length &&
			visibleCharacters
				.filter((character) =>
					sceneContract.foregroundCharacterIds.includes(character.id),
				)
				.some((character) => !hasStrongRenderIdentity(character, 2))
		) {
			warnings.push("foreground_identity_thin");
		}
		if (
			visibleCharacters.length >= 2 &&
			!sceneContract?.foregroundCharacterIds.length
		) {
			warnings.push("scene_visual_roles_unclear");
		}
		if (
			visibleCharacters.length >= 2 &&
			!scene.visualSubject &&
			!scene.discoveryPoint &&
			!scene.locationAnchor
		) {
			warnings.push("multi_character_staging_thin");
		}

		if (index === 0 && !scene.discoveryPoint) {
			warnings.push("weak_hook_discovery");
		}
		if (
			index === scenes.length - 1 &&
			!scene.discoveryPoint &&
			!scene.transitionType?.includes("payoff")
		) {
			warnings.push("weak_payoff_discovery");
		}

		if (!scene.locationAnchor) warnings.push("missing_location_anchor");
		if (!scene.visualSubject) warnings.push("missing_visual_subject");
		if (!scene.motionBeat) warnings.push("missing_motion_beat");
		if (
			isNarrationThin(
				scene.narration,
				scene.duration === 3 || scene.duration === 7 || scene.duration === 10 ? scene.duration : 5,
			)
		) {
			warnings.push("thin_narration");
		}

		const WARNING_WEIGHTS: Record<string, number> = {
			missing_visual_subject: 20,
			missing_location_anchor: 15,
			weak_hook_discovery: 12,
			weak_payoff_discovery: 12,
			missing_motion_beat: 10,
			moderation_risk: 10,
			multi_character_identity_thin: 10,
			render_identity_thin: 10,
			foreground_identity_thin: 12,
			scene_visual_roles_unclear: 8,
			multi_character_staging_thin: 8,
			video_prompt_overloaded: 8,
			thin_narration: 5,
			viral_hook_weak: 14,
			viral_middle_no_new_turn: 10,
			viral_payoff_weak: 14,
			absurd_attempt_missing_deadpan_result: 12,
			visible_text_language_mismatch: 16,
			character_identity_overloaded: 10,
			video_motion_too_thin_for_duration: 12,
		};
		const penalty = warnings.reduce(
			(sum, w) => sum + (WARNING_WEIGHTS[w] ?? 8),
			0,
		);
		const score = Math.max(10, 100 - penalty);

		return {
			imagePrompt,
			videoPrompt,
			promptQualityScore: score,
			promptQualityWarnings: dedupeClauses(warnings),
			promptRepairApplied: repaired,
		};
	});
}
