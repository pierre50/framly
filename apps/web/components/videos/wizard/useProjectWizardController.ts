"use client";

import {
	getNarrationDurationValidation,
	getVideoUiCopy,
	type StoryboardSceneBrief,
	VIDEO_GENERATION_CANCEL_REQUESTED,
	type ProjectDirtyStep,
	type ProjectLastVisitedStep,
} from "@framly/shared";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
import { useLanguage } from "@/context/LanguageContext";
import { useProjectPolling } from "@/hooks/useProjectPolling";
import { apiClient } from "@/lib/api-client";
import type { ProjectSetupValues } from "../ProjectSetupForm";
import {
	buildSceneDraftPayload,
	getDraftStepLabel,
	getPreviousViewedStep,
	getStepMeta,
	getUnlockedStep,
	getViewMode,
	getVisibleStep,
	toDecomposedScene,
	type VideoStep,
} from "./videoWizard.utils";

function areStringArraysEqual(left: string[], right: string[]) {
	return (
		left.length === right.length &&
		left.every((value, index) => value === right[index])
	);
}

function areScenesEqual(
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

function mergePendingScenesWithVideo(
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

function mergePromptDrafts(localPrompts: string[], remotePrompts: string[]) {
	return remotePrompts.map((prompt, index) => localPrompts[index] ?? prompt);
}

function normalizeStoryboardBrief(brief: string) {
	return brief.trim().replace(/\s+/g, " ");
}

function normalizeStoryboardScene(scene: StoryboardSceneBrief, index: number) {
	return {
		id: scene.id ?? null,
		order: index + 1,
		duration: scene.duration,
		brief: normalizeStoryboardBrief(scene.brief),
		characterIds: scene.characterIds?.filter(Boolean) ?? [],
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

function getStoryboardScenesSignature(scenes: StoryboardSceneBrief[]) {
	return JSON.stringify(
		scenes.map((scene, index) => normalizeStoryboardScene(scene, index)),
	);
}

function areStoryboardScenesEqual(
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

export function useProjectWizardController(projectId: string) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const forcePollingRef = useRef(false);
	const pendingSnapshotsRef = useRef<
		Map<number, { imageUrl: string | null; videoUrl: string | null }>
	>(new Map());
	const { project, error, triggerPoll, refresh } = useProjectPolling(projectId);
	const video = project;
	const currentProjectId = projectId;
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();

	const [isGeneratingAllAudio, setIsGeneratingAllAudio] = useState(false);
	const [optimisticAudioGeneratingIds, setOptimisticAudioGeneratingIds] =
		useState<Set<string>>(new Set());
	const [globalAudioTargetIds, setGlobalAudioTargetIds] =
		useState<Set<string> | null>(null);
	const [isStartingAssembly, setIsStartingAssembly] = useState(false);
	const [isRetryingAssembly, setIsRetryingAssembly] = useState(false);
	const [regeneratingCount, setRegeneratingCount] = useState(0);
	const [isGeneratingMissingImages, setIsGeneratingMissingImages] =
		useState(false);
	const [isGeneratingMissingVideos, setIsGeneratingMissingVideos] =
		useState(false);
	const [isCancellingGeneration, setIsCancellingGeneration] = useState(false);
	const [
		optimisticImageGeneratingIndexes,
		setOptimisticImageGeneratingIndexes,
	] = useState<Set<number>>(new Set());
	const [
		optimisticVideoGeneratingIndexes,
		setOptimisticVideoGeneratingIndexes,
	] = useState<Set<number>>(new Set());
	const [displayStep, setRawDisplayStep] = useState<VideoStep>(1);
	const [lastVisitedStep, setLastVisitedStep] =
		useState<Exclude<VideoStep, 0>>(1);
	const [pendingScenes, setPendingScenes] = useState<
		ReturnType<typeof toDecomposedScene>[] | null
	>(null);
	const [pendingStoryboardScenes, setPendingStoryboardScenes] = useState<
		StoryboardSceneBrief[] | null
	>(null);
	const [localDraftFromStep, setLocalDraftFromStep] =
		useState<ProjectDirtyStep | null>(null);
	const [imagePrompts, setImagePrompts] = useState<string[]>([]);
	const [videoPrompts, setVideoPrompts] = useState<string[]>([]);
	const [preview, setPreview] = useState<{
		url: string;
		type: "image" | "video";
		label: string;
	} | null>(null);

	const imageBatchCancelRequestedRef = useRef(false);
	const videoBatchCancelRequestedRef = useRef(false);
	const hydratedStepVideoIdRef = useRef<string | null>(null);
	const persistedLastVisitedStepRef = useRef<ProjectLastVisitedStep | null>(null);
	const skipNextStepPersistRef = useRef(false);
	const shouldAutoOpenFinalStepRef = useRef(false);
	const promptInitKeyRef = useRef<string | null>(null);
	const storyboardAutosaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const storyboardSaveInFlightRef = useRef(false);
	const storyboardQueuedSaveRef = useRef<StoryboardSceneBrief[] | null>(null);
	const storyboardLastSavedSignatureRef = useRef<string>("");

	function scrollToWizardTop() {
		if (typeof window === "undefined") return;
		window.scrollTo({ top: 0, behavior: "smooth" });
	}

	function setDisplayStep(
		value: VideoStep | ((currentStep: VideoStep) => VideoStep),
	) {
		scrollToWizardTop();
		setRawDisplayStep(value);
	}

	useEffect(() => {
		if (!video) return;
		const nextScenes = video.scenes.map(toDecomposedScene);
		setPendingScenes((currentScenes) => {
			if (!currentScenes) {
				return nextScenes;
			}

			if (!hasLocalDraftChangesUpTo(1)) {
				return areScenesEqual(currentScenes, nextScenes)
					? currentScenes
					: nextScenes;
			}

			const mergedScenes = mergePendingScenesWithVideo(
				currentScenes,
				nextScenes,
			);
			return areScenesEqual(currentScenes, mergedScenes)
				? currentScenes
				: mergedScenes;
		});
	}, [video, localDraftFromStep]);

	useEffect(() => {
		if (!video) return;
		const nextStoryboard =
			video.storyboardScenes?.map((scene, index) => ({
				id: scene.id,
				order: index + 1,
				duration: scene.duration,
				brief: scene.brief,
				characterIds: scene.characterIds,
				userBeat: scene.userBeat,
				visualBeat: scene.visualBeat,
				reveal: scene.reveal,
				mustPreserve: scene.mustPreserve,
				forbidden: scene.forbidden,
			})) ?? [];
		storyboardLastSavedSignatureRef.current =
			getStoryboardScenesSignature(nextStoryboard);
		setPendingStoryboardScenes((current) => {
			if (!current) return nextStoryboard;
			const currentSignature = getStoryboardScenesSignature(current);
			const nextSignature = getStoryboardScenesSignature(nextStoryboard);
			return currentSignature === nextSignature ? current : nextStoryboard;
		});
	}, [video]);

	useEffect(() => {
		return () => {
			if (storyboardAutosaveTimeoutRef.current) {
				clearTimeout(storyboardAutosaveTimeoutRef.current);
			}
		};
	}, []);

	useEffect(() => {
		if (!video) return;
		const imagePromptValues = video.scenes.map((scene) => scene.imagePrompt);
		const videoPromptValues = video.scenes.map((scene) => scene.videoPrompt);
		const key = `${video.id}_${video.scenes.map((scene) => scene.id).join("_")}`;
		const isFirstHydration = promptInitKeyRef.current !== key;
		promptInitKeyRef.current = key;

		setImagePrompts((current) => {
			if (isFirstHydration || !hasLocalDraftChangesUpTo(2)) {
				return areStringArraysEqual(current, imagePromptValues)
					? current
					: imagePromptValues;
			}
			const mergedPrompts = mergePromptDrafts(current, imagePromptValues);
			return areStringArraysEqual(current, mergedPrompts)
				? current
				: mergedPrompts;
		});

		setVideoPrompts((current) => {
			if (isFirstHydration || !hasLocalDraftChangesUpTo(3)) {
				return areStringArraysEqual(current, videoPromptValues)
					? current
					: videoPromptValues;
			}
			const mergedPrompts = mergePromptDrafts(current, videoPromptValues);
			return areStringArraysEqual(current, mergedPrompts)
				? current
				: mergedPrompts;
		});
	}, [video, localDraftFromStep]);

	useEffect(() => {
		if (!video) return;
		setLocalDraftFromStep(null);
	}, [video?.id]);

	useEffect(() => {
		if (!video) return;
		if (video.status === "assembling") return;
		if (video.status === "error") {
			shouldAutoOpenFinalStepRef.current = false;
		}
		setIsStartingAssembly(false);
		setIsRetryingAssembly(false);
	}, [video]);

	useEffect(() => {
		if (
			displayStep === 5 &&
			shouldAutoOpenFinalStepRef.current &&
			video?.status === "done" &&
			video.finalVideoUrl
		) {
			shouldAutoOpenFinalStepRef.current = false;
			setDisplayStep(5);
		}
	}, [displayStep, video?.finalVideoUrl, video?.status]);

	useEffect(() => {
		if (!video) return;

		setOptimisticAudioGeneratingIds((current) => {
			if (current.size === 0) return current;

			const next = new Set<string>();
			for (const id of current) {
				const scene = video.scenes.find((item) => item.id === id);
				if (!scene) continue;
				if ((!scene.audioUrl || scene.audioStale) && scene.status !== "error") {
					next.add(id);
				}
			}
			return next.size === current.size &&
				Array.from(next).every((id) => current.has(id))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!video) return;

		setOptimisticImageGeneratingIndexes((current) => {
			if (current.size === 0) return current;

			const next = new Set<number>();
			for (const index of current) {
				const scene = video.scenes[index];
				if (!scene) continue;
				if (
					scene.status !== "generating_image" &&
					scene.status !== "pending" &&
					scene.status !== "error"
				) {
					next.add(index);
				}
			}

			return next.size === current.size &&
				Array.from(next).every((index) => current.has(index))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!video) return;

		setOptimisticVideoGeneratingIndexes((current) => {
			if (current.size === 0) return current;

			const next = new Set<number>();
			for (const index of current) {
				const scene = video.scenes[index];
				if (!scene) continue;
				if (
					scene.status !== "generating_video" &&
					scene.status !== "done" &&
					scene.status !== "error"
				) {
					next.add(index);
				}
			}

			return next.size === current.size &&
				Array.from(next).every((index) => current.has(index))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!video || !globalAudioTargetIds) return;

		const isGlobalAudioFinished = Array.from(globalAudioTargetIds).every(
			(id) => {
				const scene = video.scenes.find((item) => item.id === id);
				return !scene || !!scene.audioUrl || scene.status === "error";
			},
		);

		if (isGlobalAudioFinished) {
			setIsGeneratingAllAudio(false);
			setGlobalAudioTargetIds(null);
		}
	}, [globalAudioTargetIds, video]);

	function openPreview(url: string, type: "image" | "video", label: string) {
		setPreview({ url, type, label });
	}

	async function saveSceneDraft(
		scenes: ReturnType<typeof toDecomposedScene>[],
		dirtyFromStep: ProjectDirtyStep,
	) {
		void dirtyFromStep;
		await apiClient.patch(`/projects/${currentProjectId}/scenes`, { scenes });
		setLocalDraftFromStep(null);
		await refresh();
	}

	async function saveStoryboardDraft(storyboardScenes: StoryboardSceneBrief[]) {
		await apiClient.patch(`/projects/${currentProjectId}/storyboard`, {
			storyboardScenes,
		});
		await refresh();
	}

	async function flushStoryboardAutosave(storyboardScenes: StoryboardSceneBrief[]) {
		const normalizedScenes = storyboardScenes.map((scene, index) => ({
			...scene,
			order: index + 1,
			brief: normalizeStoryboardBrief(scene.brief),
		}));
		const nextSignature = getStoryboardScenesSignature(normalizedScenes);

		if (nextSignature === storyboardLastSavedSignatureRef.current) {
			return;
		}

		if (storyboardSaveInFlightRef.current) {
			storyboardQueuedSaveRef.current = normalizedScenes;
			return;
		}

		storyboardSaveInFlightRef.current = true;

		try {
			await saveStoryboardDraft(normalizedScenes);
			storyboardLastSavedSignatureRef.current = nextSignature;
		} catch {
			toast.error(copy.page.toasts.saveScenesError);
		} finally {
			storyboardSaveInFlightRef.current = false;
			const queuedScenes = storyboardQueuedSaveRef.current;
			storyboardQueuedSaveRef.current = null;
			if (queuedScenes) {
				void flushStoryboardAutosave(queuedScenes);
			}
		}
	}

	function hasLocalDraftChangesUpTo(step: ProjectDirtyStep) {
		return Boolean(localDraftFromStep && localDraftFromStep <= step);
	}

	function updatePendingScene(
		index: number,
		updated: ReturnType<typeof toDecomposedScene>,
	) {
		setLocalDraftFromStep(1);
		setPendingScenes(
			(previousScenes) =>
				previousScenes?.map((scene, sceneIndex) =>
					sceneIndex === index ? updated : scene,
				) ?? null,
		);
	}

	function updatePendingStoryboardScene(
		index: number,
		updated: StoryboardSceneBrief,
	) {
		setPendingStoryboardScenes(
			(previousScenes) =>
				previousScenes?.map((scene, sceneIndex) =>
					sceneIndex === index
						? { ...updated, order: index + 1 }
						: { ...scene, order: sceneIndex + 1 },
				) ?? null,
		);
	}

	function addPendingStoryboardScene() {
		setPendingStoryboardScenes((previousScenes) => {
			const current = previousScenes ?? [];
			return [
				...current,
				{
					id: crypto.randomUUID(),
					order: current.length + 1,
					duration: 5,
					brief: "",
				},
			];
		});
	}

	function removePendingStoryboardScene(index: number) {
		setPendingStoryboardScenes((previousScenes) =>
			(previousScenes ?? [])
				.filter((_, sceneIndex) => sceneIndex !== index)
				.map((scene, sceneIndex) => ({
					...scene,
					order: sceneIndex + 1,
				})),
		);
	}

	function movePendingStoryboardScene(
		index: number,
		direction: "up" | "down",
	) {
		setPendingStoryboardScenes((previousScenes) => {
			const current = [...(previousScenes ?? [])];
			const targetIndex = direction === "up" ? index - 1 : index + 1;

			if (
				index < 0 ||
				index >= current.length ||
				targetIndex < 0 ||
				targetIndex >= current.length
			) {
				return previousScenes;
			}

			const currentScene = current[index];
			const targetScene = current[targetIndex];

			if (!currentScene || !targetScene) {
				return previousScenes;
			}

			current[index] = targetScene;
			current[targetIndex] = currentScene;

			return current.map((scene, sceneIndex) => ({
				...scene,
				order: sceneIndex + 1,
			}));
		});
	}

	useEffect(() => {
		if (!video || !pendingStoryboardScenes) return;

		const nextSignature = getStoryboardScenesSignature(pendingStoryboardScenes);
		if (nextSignature === storyboardLastSavedSignatureRef.current) {
			return;
		}

		if (storyboardAutosaveTimeoutRef.current) {
			clearTimeout(storyboardAutosaveTimeoutRef.current);
		}

		storyboardAutosaveTimeoutRef.current = setTimeout(() => {
			void flushStoryboardAutosave(pendingStoryboardScenes);
		}, 600);

		return () => {
			if (storyboardAutosaveTimeoutRef.current) {
				clearTimeout(storyboardAutosaveTimeoutRef.current);
				storyboardAutosaveTimeoutRef.current = null;
			}
		};
	}, [pendingStoryboardScenes, video]);

	async function handleGenerateAudio(index: number) {
		if (!pendingScenes) return;
		const scene = pendingScenes[index];
		if (!scene) return;

		setOptimisticAudioGeneratingIds((current) =>
			new Set(current).add(scene.id),
		);

		try {
			if (hasLocalDraftChangesUpTo(1)) {
				await saveSceneDraft(pendingScenes, 1);
			}
			await apiClient.post(`/projects/${currentProjectId}/generate-audio`, {
				sceneIds: [scene.id],
			});
			triggerPoll();
		} catch {
			setOptimisticAudioGeneratingIds((current) => {
				const next = new Set(current);
				next.delete(scene.id);
				return next;
			});
			toast.error(copy.page.toasts.generateVoiceError);
		}
	}

	async function handleGenerateAllAudio() {
		if (!pendingScenes) return;

		const scenesWithoutAudio = pendingScenes
			.filter((scene) => !scene.audioUrl || scene.audioStale)
			.map((scene) => ({
				id: scene.id,
				narration: scene.narration,
				duration: scene.duration,
			}));

		if (scenesWithoutAudio.length === 0) return;

		const targetIds = new Set(scenesWithoutAudio.map((scene) => scene.id));
		setIsGeneratingAllAudio(true);
		setGlobalAudioTargetIds(targetIds);

		try {
			if (hasLocalDraftChangesUpTo(1)) {
				await saveSceneDraft(pendingScenes, 1);
			}
			await apiClient.post(`/projects/${currentProjectId}/generate-audio`, {
				sceneIds: scenesWithoutAudio.map((scene) => scene.id),
			});
			triggerPoll();
		} catch {
			setIsGeneratingAllAudio(false);
			setGlobalAudioTargetIds(null);
			toast.error(copy.page.toasts.generateMissingVoicesError);
		}
	}

	async function handleRebuildVideo(values: ProjectSetupValues) {
		const result = await decomposeScenes({
			projectId: currentProjectId,
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});
		if (!result) return;
		const { scenes, traceGroupId } = result;

		await apiClient.post(`/projects/${currentProjectId}/rebuild`, {
			prompt: values.prompt,
			template: values.template,
			language: values.language,
			character: values.character,
			targetDurationSeconds: values.targetDurationSeconds,
			scenes,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
			decomposeTraceGroupId: traceGroupId,
		});

		setPendingScenes(scenes);
		setImagePrompts(scenes.map((scene) => scene.imagePrompt));
		setVideoPrompts(scenes.map((scene) => scene.videoPrompt));
		persistedLastVisitedStepRef.current = 1;
		setLastVisitedStep(1);
		setDisplayStep(1);
		triggerPoll();
	}

	async function handleStoryboardContinue() {
		if (!video || !pendingStoryboardScenes) return;
		const storyboardScenes = pendingStoryboardScenes.map((scene, index) => ({
			...scene,
			order: index + 1,
			brief: normalizeStoryboardBrief(scene.brief),
		}));
		const persistedStoryboardScenes =
			video.storyboardScenes?.map((scene, index) => ({
				...scene,
				order: index + 1,
				brief: normalizeStoryboardBrief(scene.brief),
			})) ?? [];
		const storyboardChanged = !areStoryboardScenesEqual(
			storyboardScenes,
			persistedStoryboardScenes,
		);

		if (video.scenes.length > 0 && !storyboardChanged) {
			persistedLastVisitedStepRef.current = 1;
			setLastVisitedStep(1);
			setDisplayStep(1);
			return;
		}

		try {
			if (storyboardChanged) {
				await saveStoryboardDraft(storyboardScenes);
			}
		} catch {
			toast.error(copy.page.toasts.saveScenesError);
			return;
		}

		const result = await decomposeScenes({
			projectId: currentProjectId,
			prompt: video.prompt,
			template: video.template,
			sceneCount: storyboardScenes.length as 1 | 2 | 3 | 4 | 5 | 6 | 7,
			targetDurationSeconds: video.targetDurationSeconds,
			sceneBriefs: storyboardScenes,
			language: video.language,
			character: video.character,
			tone: video.tone,
			visualStyle: video.visualStyle,
			audioMode: video.audioMode,
			keepSourceAudioWhenAvailable: video.keepSourceAudioWhenAvailable,
			subtitleEnabled: video.subtitleEnabled,
			ambienceTrackId: video.ambienceTrackId,
		});
		if (!result) return;
		const previousScenes = video.scenes.map(toDecomposedScene);
		const previousScenesByStoryboardId = new Map(
			previousScenes
				.filter((scene) => scene.storyboardSceneId)
				.map((scene) => [scene.storyboardSceneId as string, scene]),
		);
		const changedStoryboardSceneIds = new Set(
			storyboardScenes
				.filter((scene, index) => {
					const previousScene = persistedStoryboardScenes[index];
					if (!previousScene) return true;
					return !areStoryboardScenesEqual([scene], [previousScene]);
				})
				.map((scene) => scene.id)
				.filter((sceneId): sceneId is string => Boolean(sceneId)),
		);
		const scenes = result.scenes.map((scene, index) => {
			const previousScene =
				(scene.storyboardSceneId
					? previousScenesByStoryboardId.get(scene.storyboardSceneId)
					: null) ?? previousScenes[index];

			if (
				previousScene &&
				scene.storyboardSceneId &&
				!changedStoryboardSceneIds.has(scene.storyboardSceneId)
			) {
				return {
					...previousScene,
					order: scene.order,
					storyboardSceneId: scene.storyboardSceneId,
				};
			}

			return {
				...scene,
				id: previousScene?.id ?? scene.id,
				audioUrl: previousScene?.audioUrl ?? scene.audioUrl ?? null,
				audioDurationSeconds:
					previousScene?.audioDurationSeconds ??
					scene.audioDurationSeconds ??
					null,
				status: previousScene?.status ?? scene.status ?? "pending",
				errorMessage: previousScene?.errorMessage ?? null,
			};
		});

		await apiClient.patch(`/projects/${currentProjectId}/scenes`, { scenes });

		setPendingScenes(scenes);
		setImagePrompts(scenes.map((scene) => scene.imagePrompt));
		setVideoPrompts(scenes.map((scene) => scene.videoPrompt));
		persistedLastVisitedStepRef.current = 1;
		setLastVisitedStep(1);
		setDisplayStep(1);
		triggerPoll();
	}

	async function handleGenerateMissingImages() {
		if (!video) return;

		const missingScenes = video.scenes
			.map((scene, index) => ({ scene, index }))
			.filter(
				({ scene }) =>
					(!scene.imageUrl || scene.imageStale) &&
					scene.status !== "generating_image",
			);

		if (missingScenes.length === 0) return;

		setIsGeneratingMissingImages(true);
		imageBatchCancelRequestedRef.current = false;

		try {
			if (imageBatchCancelRequestedRef.current) return;
			if (hasLocalDraftChangesUpTo(2)) {
				await saveSceneDraft(
					buildSceneDraftPayload(video.scenes, imagePrompts, videoPrompts),
					2,
				);
			}
			await apiClient.post(`/projects/${currentProjectId}/generate-images`, {
				sceneIds: missingScenes.map(({ scene }) => scene.id),
			});
			triggerPoll();
		} catch {
			toast.error(copy.page.toasts.generateMissingImagesError);
		} finally {
			const wasCancelled = imageBatchCancelRequestedRef.current;
			imageBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingImages(false);
			if (wasCancelled) {
				toast.success(copy.page.toasts.cancelImagesSuccess);
			}
		}
	}

	async function handleGenerateMissingVideos() {
		if (!video) return;

		const missingScenes = video.scenes
			.map((scene, index) => ({ scene, index }))
			.filter(
				({ scene }) =>
					scene.imageUrl &&
					!scene.imageStale &&
					(!scene.videoUrl || scene.videoStale) &&
					scene.status !== "generating_video",
			);

		if (missingScenes.length === 0) return;

		setIsGeneratingMissingVideos(true);
		videoBatchCancelRequestedRef.current = false;

		try {
			if (videoBatchCancelRequestedRef.current) return;
			if (hasLocalDraftChangesUpTo(3)) {
				await saveSceneDraft(
					buildSceneDraftPayload(video.scenes, imagePrompts, videoPrompts),
					3,
				);
			}
			await apiClient.post(`/projects/${currentProjectId}/generate-videos`, {
				sceneIds: missingScenes.map(({ scene }) => scene.id),
			});
			triggerPoll();
		} catch {
			toast.error(copy.page.toasts.generateMissingVideosError);
		} finally {
			const wasCancelled = videoBatchCancelRequestedRef.current;
			videoBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingVideos(false);
			if (wasCancelled) {
				toast.success(copy.page.toasts.cancelVideosSuccess);
			}
		}
	}

	function shouldRegenerateFinalVideo() {
		if (!video?.finalVideoUrl) {
			return false;
		}

		if (effectiveDirtyFromStep) {
			return true;
		}

		return Boolean(
			video.hasDraftChanges ||
				video.status === "videos_ready" ||
				video.status === "error",
		);
	}

	function shouldAutoAssembleFromFinalStep() {
		if (!video) return false;
		const nonErroredScenes = video.scenes.filter(
			(scene) => scene.status !== "error",
		);
		const hasAssembleableScenes =
			nonErroredScenes.length > 0 &&
			nonErroredScenes.every((scene) => !!scene.videoUrl && !scene.audioStale);

		if (video.status === "assembling" || video.status === "generating_videos") {
			return false;
		}

		if (!hasAssembleableScenes) {
			return false;
		}

		if (video.status === "videos_ready") {
			return true;
		}

		if (effectiveDirtyFromStep === 4) {
			return true;
		}

		if (video.hasDraftChanges) {
			return true;
		}

		if (!video.finalVideoUrl) {
			return true;
		}

		return false;
	}

	async function handleVideoStepContinue() {
		if (!video) return;

		if (videoPrimaryAction === "continue") {
			setDisplayStep(5);
			if (shouldAutoAssembleFromFinalStep()) {
				await handleAssemble();
			}
			return;
		}

		setDisplayStep(5);
		await handleAssemble();
	}

	async function handleCancelQueuedGeneration() {
		setIsCancellingGeneration(true);
		try {
			await apiClient.post(`/projects/${currentProjectId}/cancel-generation`, {});
			toast.success(copy.page.toasts.cancelGenerationSuccess);
			triggerPoll();
		} catch {
			toast.error(copy.page.toasts.cancelGenerationError);
		} finally {
			setIsCancellingGeneration(false);
		}
	}

	async function handleAssemble() {
		shouldAutoOpenFinalStepRef.current = true;
		setIsStartingAssembly(true);
		try {
			await apiClient.post(`/projects/${currentProjectId}/assemble`, {});
			triggerPoll();
		} catch {
			shouldAutoOpenFinalStepRef.current = false;
			toast.error(copy.page.toasts.startAssemblyError);
			setIsStartingAssembly(false);
		}
	}

	async function handleRetryAssembly() {
		shouldAutoOpenFinalStepRef.current = true;
		setIsRetryingAssembly(true);
		try {
			await apiClient.post(`/projects/${currentProjectId}/retry-assembly`, {});
			triggerPoll();
		} catch {
			shouldAutoOpenFinalStepRef.current = false;
			toast.error(copy.page.toasts.retryAssemblyError);
			setIsRetryingAssembly(false);
		}
	}

	useEffect(() => {
		if (!video || !isGeneratingMissingVideos) return;

		if (
			video.status === "generating_videos" ||
			video.status === "videos_ready" ||
			video.status === "assembling" ||
			video.status === "done" ||
			video.status === "error"
		) {
			setIsGeneratingMissingVideos(false);
		}
	}, [isGeneratingMissingVideos, video, video?.status]);

	function handleRegenerationStart(index: number) {
		setRegeneratingCount((current) => current + 1);
		pendingSnapshotsRef.current.set(index, {
			imageUrl: video?.scenes[index]?.imageUrl ?? null,
			videoUrl: video?.scenes[index]?.videoUrl ?? null,
		});
		forcePollingRef.current = true;
		triggerPoll();
	}

	function handleRegenerationEnd() {
		setRegeneratingCount((current) => Math.max(0, current - 1));
	}

	// Clear force polling as soon as we observe the regenerated scene's URL has changed
	useEffect(() => {
		if (!video || pendingSnapshotsRef.current.size === 0) return;

		for (const [index, snapshot] of pendingSnapshotsRef.current) {
			const scene = video.scenes[index];
			if (!scene) {
				pendingSnapshotsRef.current.delete(index);
				continue;
			}
			const isDone =
				scene.imageUrl !== snapshot.imageUrl ||
				scene.videoUrl !== snapshot.videoUrl ||
				scene.status === "error";
			if (isDone) {
				pendingSnapshotsRef.current.delete(index);
			}
		}

		if (pendingSnapshotsRef.current.size === 0) {
			forcePollingRef.current = false;
		}
	}, [video]);

	const editableScenes = video
		? (pendingScenes ?? video.scenes.map(toDecomposedScene))
		: [];
	const editableStoryboardScenes = pendingStoryboardScenes ?? [];
	const hasStoryboardFlow =
		(video?.storyboardScenes?.length ?? 0) > 0 ||
		editableStoryboardScenes.length > 0;
	const storyboardTargetDuration =
		video?.targetDurationSeconds ??
		editableStoryboardScenes.reduce<number>(
			(sum, scene) => sum + scene.duration,
			0,
		);
	const storyboardDurationTotal = editableStoryboardScenes.reduce(
		(sum, scene) => sum + scene.duration,
		0,
	);
	const storyboardDurationDelta =
		storyboardDurationTotal - storyboardTargetDuration;
	const storyboardHasEmptyScene = editableStoryboardScenes.some(
		(scene) => scene.brief.trim().length === 0,
	);
	const isStoryboardReady =
		editableStoryboardScenes.length > 0 &&
		!storyboardHasEmptyScene &&
		storyboardDurationDelta === 0;
	const isStoryboardStatus = video?.status === "storyboard_ready";
	const hasNarration = video ? video.audioMode !== "none" : true;
	const invalidPendingNarrationCount = editableScenes.filter(
		(scene) =>
			getNarrationDurationValidation({
				narration: scene.narration,
				duration: scene.duration,
				language: video?.language ?? "fr",
			}).isTooLong,
	).length;
	const effectiveDirtyFromStep =
		localDraftFromStep ?? video?.dirtyFromStep ?? null;
	const hasDraftChanges = Boolean(localDraftFromStep || video?.hasDraftChanges);
	const missingPendingNarrationCount = editableScenes.filter(
		(scene) => scene.narration.trim().length === 0,
	).length;
	const audioGeneratingIds = new Set(
		video?.scenes
			.filter((scene) => scene.status === "generating_audio")
			.map((scene) => scene.id) ?? [],
	);
	for (const sceneId of optimisticAudioGeneratingIds) {
		audioGeneratingIds.add(sceneId);
	}

	const isPendingScenesStepReady = hasNarration
		? editableScenes.length > 0 &&
			invalidPendingNarrationCount === 0 &&
			editableScenes.every((scene) => !!scene.audioUrl && !scene.audioStale)
		: editableScenes.length > 0 &&
			missingPendingNarrationCount === 0 &&
			invalidPendingNarrationCount === 0;
	const unlockedStep = video
		? getUnlockedStep(video, hasNarration, isPendingScenesStepReady)
		: 1;
	const rawProjectStep = unlockedStep;
	const rawCurrentProjectStep =
		hasDraftChanges && effectiveDirtyFromStep
			? effectiveDirtyFromStep
			: unlockedStep;
	const projectStep = getVisibleStep(rawProjectStep) as Exclude<VideoStep, 0>;
	const currentProjectStep = getVisibleStep(rawCurrentProjectStep) as Exclude<
		VideoStep,
		0
	>;
	const visibleDisplayStep = getVisibleStep(displayStep);
	const viewMode = getViewMode(
		visibleDisplayStep,
		currentProjectStep,
		hasDraftChanges,
		effectiveDirtyFromStep,
	);
	const isReviewMode = viewMode === "review";
	const isDraftMode = viewMode === "draft";

	useEffect(() => {
		if (displayStep === 0 || isReviewMode) return;
		setLastVisitedStep(displayStep as Exclude<VideoStep, 0>);
	}, [displayStep, isReviewMode]);

	useEffect(() => {
		if (!video || hydratedStepVideoIdRef.current === video.id) return;
		hydratedStepVideoIdRef.current = video.id;
		persistedLastVisitedStepRef.current = video.lastVisitedStep;
		skipNextStepPersistRef.current = true;
		setLastVisitedStep(video.lastVisitedStep);
		if (video.status === "storyboard_ready") {
			setRawDisplayStep(0);
			return;
		}
		setRawDisplayStep(
			getVisibleStep(
				Math.min(video.lastVisitedStep, rawProjectStep) as Exclude<
					VideoStep,
					0
				>,
			) as Exclude<VideoStep, 0>,
		);
	}, [rawProjectStep, video]);

	useEffect(() => {
		setRawDisplayStep((currentStep) => {
			if (currentStep === 0) return currentStep;
			const nextStep = getVisibleStep(currentStep);
			if (nextStep === 5 && video?.status === "error") return nextStep;
			return Math.min(nextStep, projectStep) as VideoStep;
		});
	}, [projectStep, video?.status]);

	useEffect(() => {
		if (!video || hydratedStepVideoIdRef.current !== video.id) {
			return;
		}

		if (skipNextStepPersistRef.current) {
			skipNextStepPersistRef.current = false;
			return;
		}

		if (lastVisitedStep === persistedLastVisitedStepRef.current) return;

		const nextLastVisitedStep = lastVisitedStep;
		persistedLastVisitedStepRef.current = nextLastVisitedStep;

		void apiClient
			.patch(`/projects/${video.id}/last-visited-step`, {
				lastVisitedStep: nextLastVisitedStep,
			})
			.catch(() => {
				persistedLastVisitedStepRef.current = video.lastVisitedStep;
			});
	}, [lastVisitedStep, video]);

	const allScenesErrored = video?.scenes.length
		? video.scenes.every((scene) => scene.status === "error")
		: false;
	const missingPendingAudioCount = editableScenes.filter(
		(scene) => !scene.audioUrl || scene.audioStale,
	).length;
	const effectiveMissingPendingAudioCount = hasNarration
		? missingPendingAudioCount
		: 0;
	const allImagesReady = video?.scenes.length
		? video.scenes.every(
				(scene) => !!scene.imageUrl || scene.status === "error",
			)
		: false;
	const audioReady = video
		? hasNarration
			? video.scenes.filter((scene) => scene.audioUrl && !scene.audioStale)
					.length
			: video.scenes.length
		: 0;
	const imagesReady = video
		? video.scenes.filter((scene) => !!scene.imageUrl).length
		: 0;
	const videosReady = video
		? video.scenes.filter((scene) => !!scene.videoUrl).length
		: 0;
	const hasAnyGeneratedVideos = videosReady > 0;
	const missingImagesCount = video
		? video.scenes.filter((scene) => !scene.imageUrl).length
		: 0;
	const missingVideosCount = video
		? video.scenes.filter(
				(scene) => scene.imageUrl && !scene.imageStale && !scene.videoUrl,
			).length
		: 0;
	const staleImagesCount = video
		? video.scenes.filter((scene) => scene.imageStale).length
		: 0;
	const staleVideosCount = video
		? video.scenes.filter((scene) => scene.videoStale).length
		: 0;
	const isVideosStepReady =
		missingVideosCount === 0 && !hasLocalDraftChangesUpTo(3);
	const hasReadyFinalVideo =
		Boolean(video?.finalVideoUrl) &&
		video?.status === "done" &&
		!video?.hasDraftChanges;
	const videoPrimaryAction: "generate" | "regenerate" | "continue" =
		!hasReadyFinalVideo && !video?.finalVideoUrl
			? "generate"
			: shouldRegenerateFinalVideo()
				? "regenerate"
				: "continue";
	const total = video?.scenes.length || 1;
	const scenesToRender = video?.scenes.length
		? video.scenes
		: Array.from({ length: 4 }, (_, index) => ({
				id: `placeholder_${index}`,
				order: index + 1,
				narration: "",
				imagePrompt: "",
				videoPrompt: "",
				duration: 5 as const,
				audioUrl: null,
				audioDurationSeconds: null,
				narrationFitStatus: null,
				narrationFitAttempts: null,
				audioStale: false,
				imageStale: false,
				videoStale: false,
				imageUrl: null,
				videoUrl: null,
				status: "pending" as const,
				errorMessage: null,
			}));
	const isAssemblyStageBusy =
		isStartingAssembly || video?.status === "assembling";
	const isFinalStepBusy = isStartingAssembly || video?.status === "assembling";
	const localizedStepMeta = getStepMeta(
		visibleDisplayStep,
		video?.status ?? "pending",
		hasNarration,
		copy,
		{
			audioReady,
			imagesReady,
			total,
			videosReady,
		},
	);
	const currentStepMeta = getStepMeta(
		currentProjectStep,
		video?.status ?? "pending",
		hasNarration,
		copy,
		{
			audioReady,
			imagesReady,
			total,
			videosReady,
		},
	);
	const draftStepLabel =
		effectiveDirtyFromStep && effectiveDirtyFromStep >= 1
			? getDraftStepLabel(effectiveDirtyFromStep, hasNarration, copy)
			: undefined;
	const isPromptReviewMode =
		visibleDisplayStep === 0 &&
		lastVisitedStep >= 1 &&
		!isStoryboardStatus &&
		!hasStoryboardFlow;

	function handleImagePromptChange(index: number, value: string) {
		setLocalDraftFromStep((current) =>
			current ? (Math.min(current, 2) as ProjectDirtyStep) : 2,
		);
		setImagePrompts((current) =>
			current.map((prompt, promptIndex) =>
				promptIndex === index ? value : prompt,
			),
		);
	}

	function handleVideoPromptChange(index: number, value: string) {
		setLocalDraftFromStep((current) =>
			current ? (Math.min(current, 3) as ProjectDirtyStep) : 3,
		);
		setVideoPrompts((current) =>
			current.map((prompt, promptIndex) =>
				promptIndex === index ? value : prompt,
			),
		);
	}

	async function handleStep1Continue() {
		if (pendingScenes && hasLocalDraftChangesUpTo(1)) {
			try {
				await saveSceneDraft(pendingScenes, 1);
			} catch {
				toast.error(copy.page.toasts.saveScenesError);
				return;
			}
		}
		setDisplayStep(2);
	}

	function handleBack() {
		setDisplayStep((currentStep) =>
			getPreviousViewedStep({
				currentStep,
				projectStep: rawCurrentProjectStep,
			}),
		);
	}

	const isCancellationPending =
		video?.errorMessage === VIDEO_GENERATION_CANCEL_REQUESTED;
	const videoStatusMessage = isCancellationPending
		? copy.page.cancellationPending
		: video?.errorMessage;
	const hasQueuedAudioGeneration =
		video?.status === "generating_audio" || audioGeneratingIds.size > 0;
	const isAudioGenerationBusy =
		isGeneratingAllAudio || hasQueuedAudioGeneration || isCancellingGeneration;
	const hasQueuedImageGeneration =
		video?.status === "generating_images" ||
		Boolean(video?.scenes.some((scene) => scene.status === "generating_image"));
	const hasQueuedVideoGeneration =
		video?.status === "generating_videos" ||
		Boolean(video?.scenes.some((scene) => scene.status === "generating_video"));
	const isImageGenerationBusy =
		isGeneratingMissingImages ||
		hasQueuedImageGeneration ||
		isCancellingGeneration;
	const isVideoGenerationBusy =
		isGeneratingMissingVideos ||
		hasQueuedVideoGeneration ||
		isCancellingGeneration;
	const showInlineAssemblyErrorCard =
		visibleDisplayStep === 5 && video?.status === "error";
	const shouldShowTopErrorBanner =
		!isReviewMode &&
		!allScenesErrored &&
		Boolean(videoStatusMessage) &&
		!showInlineAssemblyErrorCard;

	return {
		copy,
		error,
		project,
		video,
		language,
		hasLocalDraftChangesUpTo,
		displayStep: visibleDisplayStep,
		lastVisitedStep,
		pendingScenes,
		imagePrompts,
		videoPrompts,
		preview,
		setDisplayStep,
		setPreview,
		isDecomposing,
		isPromptReviewMode,
		isStoryboardStatus,
		hasStoryboardFlow,
		isReviewMode,
		isDraftMode,
		projectStep,
		currentProjectStep,
		currentStepMeta,
		draftStepLabel,
		localizedStepMeta,
		hasNarration,
		editableScenes,
		editableStoryboardScenes,
		isStoryboardReady,
		storyboardTargetDuration,
		audioGeneratingIds,
		isGeneratingAllAudio,
		isAudioGenerationBusy,
		isCancellingGeneration,
		missingPendingNarrationCount,
		invalidPendingNarrationCount,
		effectiveMissingPendingAudioCount,
		isPendingScenesStepReady,
		allScenesErrored,
		allImagesReady,
		missingImagesCount,
		staleImagesCount,
		isGeneratingMissingImages,
		isImageGenerationBusy,
		regeneratingCount,
		scenesToRender,
		optimisticImageGeneratingIndexes,
		hasAnyGeneratedVideos,
		isVideosStepReady,
		videoPrimaryAction,
		missingVideosCount,
		staleVideosCount,
		isGeneratingMissingVideos,
		isVideoGenerationBusy,
		optimisticVideoGeneratingIndexes,
		isAssemblyStageBusy,
		isFinalStepBusy,
		isRetryingAssembly,
		isStartingAssembly,
		hasQueuedAudioGeneration,
		hasQueuedImageGeneration,
		hasQueuedVideoGeneration,
		showInlineAssemblyErrorCard,
		shouldShowTopErrorBanner,
		videoStatusMessage,
		imageBatchCancelRequestedRef,
		videoBatchCancelRequestedRef,
		effectiveDirtyFromStep,
		handleBack,
		handleRebuildVideo,
		handleStoryboardContinue,
		handleStep1Continue,
		handleGenerateAudio,
		handleGenerateAllAudio,
		handleGenerateMissingImages,
		handleGenerateMissingVideos,
		handleVideoStepContinue,
		handleCancelQueuedGeneration,
		handleAssemble,
		handleRetryAssembly,
		handleRegenerationStart,
		handleRegenerationEnd,
		updatePendingScene,
		updatePendingStoryboardScene,
		addPendingStoryboardScene,
		removePendingStoryboardScene,
		movePendingStoryboardScene,
		openPreview,
		saveSceneDraft,
		saveStoryboardDraft,
		handleImagePromptChange,
		handleVideoPromptChange,
		buildSceneDraftPayload,
	};
}
