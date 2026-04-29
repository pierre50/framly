"use client";

import { normalizeNarrativeRole, type StoryboardSceneBrief } from "@framly/shared";
import { toDecomposedScene } from "./videoWizard.utils";

export function areStringArraysEqual(left: string[], right: string[]) {
	return (
		left.length === right.length &&
		left.every((value, index) => value === right[index])
	);
}

export function areScenesEqual(
	left: ReturnType<typeof toDecomposedScene>[],
	right: ReturnType<typeof toDecomposedScene>[],
) {
	return (
		left.length === right.length &&
		left.every((scene, index) => {
			const other = right[index];
			return (
				other &&
				scene.id === other.id &&
				scene.order === other.order &&
				areStringArraysEqual(scene.characterIds ?? [], other.characterIds ?? []) &&
				scene.narration === other.narration &&
				scene.imagePrompt === other.imagePrompt &&
				scene.videoPrompt === other.videoPrompt &&
				scene.duration === other.duration &&
				scene.audioUrl === other.audioUrl &&
				scene.audioDurationSeconds === other.audioDurationSeconds &&
				scene.narrationFitStatus === other.narrationFitStatus &&
				scene.narrationFitAttempts === other.narrationFitAttempts &&
				scene.audioStale === other.audioStale &&
				scene.imageStale === other.imageStale &&
				scene.videoStale === other.videoStale &&
				scene.status === other.status &&
				scene.errorMessage === other.errorMessage
			);
		})
	);
}

export function mergePendingScenesWithVideo(
	localScenes: ReturnType<typeof toDecomposedScene>[],
	remoteScenes: ReturnType<typeof toDecomposedScene>[],
) {
	const remoteById = new Map(remoteScenes.map((scene) => [scene.id, scene]));

	return localScenes.map((scene) => {
		const remoteScene = remoteById.get(scene.id);
		if (!remoteScene) return scene;

		return {
			...remoteScene,
			order: scene.order,
			characterIds: scene.characterIds,
			narration: scene.narration,
			imagePrompt: scene.imagePrompt,
			videoPrompt: scene.videoPrompt,
			duration: scene.duration,
		};
	});
}

export function syncSceneDurationsFromStoryboard(
	scenes: ReturnType<typeof toDecomposedScene>[],
	storyboardScenes: StoryboardSceneBrief[],
) {
	const storyboardById = new Map(
		storyboardScenes
			.filter((scene): scene is StoryboardSceneBrief & { id: string } =>
				typeof scene.id === "string" && scene.id.length > 0,
			)
			.map((scene) => [scene.id, scene]),
	);

	return scenes.map((scene, index) => {
		const matchingStoryboardScene =
			(scene.storyboardSceneId
				? storyboardById.get(scene.storyboardSceneId)
				: null) ?? storyboardScenes[index];

		if (!matchingStoryboardScene || matchingStoryboardScene.duration === scene.duration) {
			return scene;
		}

		return {
			...scene,
			duration: matchingStoryboardScene.duration,
			audioStale: Boolean(scene.audioUrl) || Boolean(scene.audioStale),
			videoStale: true,
			errorMessage: null,
		};
	});
}

export function mergePromptDrafts(localPrompts: string[], remotePrompts: string[]) {
	return remotePrompts.map((prompt, index) => localPrompts[index] ?? prompt);
}

export function normalizeStoryboardBrief(brief: string) {
	return brief.trim().replace(/\s+/g, " ");
}

export function normalizeStoryboardScene(scene: StoryboardSceneBrief, index: number) {
	return {
		id: scene.id ?? null,
		order: index + 1,
		duration: scene.duration,
		brief: normalizeStoryboardBrief(scene.brief),
		characterIds: scene.characterIds?.filter(Boolean) ?? [],
		narrativeRole: normalizeNarrativeRole(scene.narrativeRole) || null,
		userBeat: scene.userBeat?.trim().replace(/\s+/g, " ") ?? null,
		visualBeat: scene.visualBeat?.trim().replace(/\s+/g, " ") ?? null,
		reveal: scene.reveal?.trim().replace(/\s+/g, " ") ?? null,
		mustPreserve:
			scene.mustPreserve
				?.map((item) => item.trim().replace(/\s+/g, " "))
				.filter(Boolean) ?? [],
		forbidden:
			scene.forbidden
				?.map((item) => item.trim().replace(/\s+/g, " "))
				.filter(Boolean) ?? [],
	};
}

export function getStoryboardScenesSignature(scenes: StoryboardSceneBrief[]) {
	return JSON.stringify(
		scenes.map((scene, index) => normalizeStoryboardScene(scene, index)),
	);
}

export function areStoryboardScenesEqual(
	left: StoryboardSceneBrief[],
	right: StoryboardSceneBrief[],
) {
	return (
		left.length === right.length &&
		left.every((scene, index) => {
			const normalizedScene = normalizeStoryboardScene(scene, index);
			const other = right[index];
			if (!other) return false;
			const normalizedOther = normalizeStoryboardScene(other, index);
			return (
				normalizedScene.id === normalizedOther.id &&
				normalizedScene.order === normalizedOther.order &&
				normalizedScene.duration === normalizedOther.duration &&
				normalizedScene.brief === normalizedOther.brief &&
				areStringArraysEqual(
					normalizedScene.characterIds,
					normalizedOther.characterIds,
				) &&
				normalizedScene.narrativeRole === normalizedOther.narrativeRole &&
				normalizedScene.userBeat === normalizedOther.userBeat &&
				normalizedScene.visualBeat === normalizedOther.visualBeat &&
				normalizedScene.reveal === normalizedOther.reveal &&
				areStringArraysEqual(
					normalizedScene.mustPreserve,
					normalizedOther.mustPreserve,
				) &&
				areStringArraysEqual(normalizedScene.forbidden, normalizedOther.forbidden)
			);
		})
	);
}
