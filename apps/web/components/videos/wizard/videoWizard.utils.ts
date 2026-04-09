"use client";

import type {
	DecomposedScene,
	getVideoUiCopy,
	TargetDurationOption,
	Video,
	VideoDirtyStep,
	VideoStatus,
} from "@framly/shared";

export type VideoStep = 0 | 1 | 2 | 3 | 4 | 5;
export type WizardViewMode = "active" | "review" | "draft";

const TARGET_DURATION_PRESETS: TargetDurationOption[] = [15, 30, 45, 60];
const SCENE_DURATION_OPTIONS = [5, 7, 10] as const;

type SceneDurationOption = (typeof SCENE_DURATION_OPTIONS)[number];

function getFinalStepMeta(
	status: VideoStatus,
	copy: ReturnType<typeof getVideoUiCopy>,
	_counts: {
		total: number;
		videosReady: number;
	},
) {
	return {
		activeIndex: status === "done" ? 5 : 4,
		title:
			status === "done"
				? copy.page.stepMeta.videoReady
				: status === "error"
					? copy.page.stepMeta.assemblyFailed
					: status === "videos_ready"
						? copy.page.stepMeta.assemblyReady
						: copy.page.stepMeta.assemblyInProgress,
		subtitle:
			status === "done"
				? copy.page.stepMeta.finalVideoAvailable
				: status === "error"
					? copy.page.stepMeta.assemblyFailedSubtitle
					: status === "videos_ready"
						? copy.page.stepMeta.assemblyReadySubtitle
						: copy.page.stepMeta.assemblingScenes,
	};
}

export function getVisibleStep(step: VideoStep): VideoStep {
	return step === 4 ? 5 : step;
}

export function inferTargetDurationSeconds(video: Video): TargetDurationOption {
	const explicitDuration = video.targetDurationSeconds;
	if (explicitDuration && TARGET_DURATION_PRESETS.includes(explicitDuration)) {
		return explicitDuration;
	}

	const totalDuration = video.scenes.reduce(
		(sum, scene) => sum + (scene.duration ?? 5),
		0,
	);

	return TARGET_DURATION_PRESETS.reduce((closest, current) =>
		Math.abs(current - totalDuration) < Math.abs(closest - totalDuration)
			? current
			: closest,
	);
}

export function resolveEditableSceneDurations(
	targetDurationSeconds: TargetDurationOption,
	sceneCount: number,
): SceneDurationOption[] {
	let bestDurations: SceneDurationOption[] = Array.from(
		{ length: sceneCount },
		() => 5,
	);
	let bestScore = Number.POSITIVE_INFINITY;

	function scoreDurations(durations: SceneDurationOption[]) {
		const total = durations.reduce((sum, duration) => sum + duration, 0);
		const firstDuration = durations[0] ?? 5;
		const lastDuration = durations[durations.length - 1] ?? 5;
		const distancePenalty = Math.abs(total - targetDurationSeconds) * 100;
		const edgePenalty =
			Math.abs(firstDuration - 5) * 4 + Math.abs(lastDuration - 5) * 4;
		const movementPenalty = durations.reduce((penalty, duration, index) => {
			if (index === 0) return penalty;
			const previous = durations[index - 1] ?? duration;
			return penalty + Math.abs(duration - previous);
		}, 0);

		return distancePenalty + edgePenalty + movementPenalty;
	}

	function build(
		index: number,
		current: SceneDurationOption[],
		currentTotal: number,
	) {
		if (index === sceneCount) {
			const currentScore = scoreDurations(current);
			if (currentScore < bestScore) {
				bestScore = currentScore;
				bestDurations = [...current];
			}
			return;
		}

		const remaining = sceneCount - index - 1;
		for (const duration of SCENE_DURATION_OPTIONS) {
			const nextTotal = currentTotal + duration;
			const minPossible = nextTotal + remaining * 5;
			const maxPossible = nextTotal + remaining * 10;
			const minDistance = Math.min(
				Math.abs(targetDurationSeconds - minPossible),
				Math.abs(targetDurationSeconds - maxPossible),
				minPossible <= targetDurationSeconds &&
					targetDurationSeconds <= maxPossible
					? 0
					: Number.POSITIVE_INFINITY,
			);

			if (minDistance * 100 > bestScore) continue;

			current.push(duration);
			build(index + 1, current, nextTotal);
			current.pop();
		}
	}

	build(0, [], 0);
	return bestDurations;
}

export function toDecomposedScene(
	scene: Video["scenes"][number],
): DecomposedScene {
	return {
		id: scene.id,
		order: scene.order,
		narration: scene.narration,
		imagePrompt: scene.imagePrompt,
		videoPrompt: scene.videoPrompt,
		duration: scene.duration ?? 5,
		audioUrl: scene.audioUrl ?? null,
		audioDurationSeconds: scene.audioDurationSeconds ?? null,
		narrationFitStatus: scene.narrationFitStatus ?? null,
		narrationFitAttempts: scene.narrationFitAttempts ?? null,
		audioStale: scene.audioStale ?? false,
		imageStale: scene.imageStale ?? false,
		videoStale: scene.videoStale ?? false,
		status: scene.status,
		errorMessage: scene.errorMessage,
	};
}

export function buildSceneDraftPayload(
	scenes: Video["scenes"],
	imagePrompts: string[],
	videoPrompts: string[],
): DecomposedScene[] {
	return scenes.map((scene, index) => ({
		id: scene.id,
		order: scene.order,
		narration: scene.narration,
		imagePrompt: imagePrompts[index] ?? scene.imagePrompt,
		videoPrompt: videoPrompts[index] ?? scene.videoPrompt,
		duration: scene.duration ?? 5,
		audioUrl: scene.audioUrl ?? null,
		audioDurationSeconds: scene.audioDurationSeconds ?? null,
		narrationFitStatus: scene.narrationFitStatus ?? null,
		narrationFitAttempts: scene.narrationFitAttempts ?? null,
		audioStale: scene.audioStale ?? false,
		imageStale: scene.imageStale ?? false,
		videoStale: scene.videoStale ?? false,
		status: scene.status,
		errorMessage: scene.errorMessage,
	}));
}

export function getUnlockedStep(
	video: Video,
	hasNarration: boolean,
	isScenesStepReady: boolean,
): Exclude<VideoStep, 0> {
	if (video.status === "done") return 5;
	if (video.status === "assembling") return 4;
	if (video.status === "videos_ready") return 4;
	if (
		video.status === "error" &&
		video.scenes.some((scene) => scene.status === "done" && !!scene.videoUrl)
	) {
		return 4;
	}
	if (
		video.status === "generating_videos" ||
		video.scenes.some(
			(scene) =>
				scene.status === "generating_video" ||
				scene.status === "done" ||
				!!scene.videoUrl,
		)
	) {
		return 3;
	}
	if (
		video.status === "images_ready" ||
		(video.scenes.length > 0 &&
			video.scenes.every(
				(scene) => !!scene.imageUrl || scene.status === "error",
			))
	) {
		return 3;
	}
	if (
		video.status === "generating_audio" ||
		video.status === "audio_ready" ||
		video.status === "generating_images" ||
		video.scenes.some(
			(scene) =>
				scene.status === "generating_audio" ||
				scene.status === "generating_image" ||
				!!scene.imageUrl,
		)
	) {
		return 2;
	}

	if (!hasNarration) {
		const hasExplicitlyValidatedScenes = (video.lastVisitedStep ?? 1) >= 2;
		return isScenesStepReady && hasExplicitlyValidatedScenes ? 2 : 1;
	}

	return isScenesStepReady ? 2 : 1;
}

export function getViewMode(
	viewedStep: VideoStep,
	_currentProjectStep: Exclude<VideoStep, 0>,
	hasDraftChanges: boolean,
	dirtyFromStep: VideoDirtyStep | null,
): WizardViewMode {
	if (viewedStep === 0) {
		return "review";
	}

	if (hasDraftChanges && dirtyFromStep) {
		return viewedStep <= dirtyFromStep ? "active" : "draft";
	}

	return "active";
}

export function getPreviousViewedStep(params: {
	currentStep: VideoStep;
	projectStep: Exclude<VideoStep, 0>;
}): VideoStep {
	const { currentStep, projectStep } = params;

	if (currentStep === 5 && projectStep >= 4) {
		return 3;
	}

	if (currentStep === 4) {
		return 3;
	}

	if (currentStep <= 1) {
		return 0;
	}

	return (currentStep - 1) as VideoStep;
}

export function getStepMeta(
	step: VideoStep,
	status: VideoStatus,
	hasNarration: boolean,
	copy: ReturnType<typeof getVideoUiCopy>,
	counts: {
		audioReady: number;
		imagesReady: number;
		total: number;
		videosReady: number;
	},
) {
	switch (step) {
		case 1:
			return {
				activeIndex: 1,
				title: hasNarration
					? copy.page.stepMeta.scenesAndVoices
					: copy.page.stepMeta.scenesOnly,
				subtitle: hasNarration
					? copy.page.stepMeta.scenesAndVoicesSubtitle
					: copy.page.stepMeta.scenesOnlySubtitle,
			};
		case 2:
			return {
				activeIndex: 2,
				title:
					counts.imagesReady >= counts.total || status === "images_ready"
						? copy.page.stepMeta.imagesReady
						: status === "generating_images"
							? copy.page.stepMeta.generatingImages
							: copy.page.stepMeta.preparingImages,
				subtitle: copy.page.stepMeta.imagesGenerated(
					counts.imagesReady,
					counts.total,
				),
			};
		case 3:
			return {
				activeIndex: 3,
				title:
					counts.videosReady >= counts.total || status === "videos_ready"
						? copy.page.stepMeta.videosReady
						: copy.page.stepMeta.generatingVideos,
				subtitle: copy.page.stepMeta.videosGenerated(
					counts.videosReady,
					counts.total,
				),
			};
		case 4:
			return getFinalStepMeta(status, copy, {
				total: counts.total,
				videosReady: counts.videosReady,
			});
		case 5:
			return getFinalStepMeta(status, copy, {
				total: counts.total,
				videosReady: counts.videosReady,
			});
		default:
			return {
				activeIndex: 1,
				title: copy.page.stepMeta.scenesAndVoices,
				subtitle: undefined,
			};
	}
}

export function getDraftStepLabel(
	step: Exclude<VideoStep, 0>,
	hasNarration: boolean,
	copy: ReturnType<typeof getVideoUiCopy>,
): string {
	switch (step) {
		case 1:
			return hasNarration
				? copy.page.stepMeta.scenesAndVoices
				: copy.page.stepMeta.scenesOnly;
		case 2:
			return copy.steps[2] ?? copy.page.stepMeta.imagesReady;
		case 3:
			return copy.steps[3] ?? copy.page.stepMeta.videosReady;
		case 4:
			return copy.steps[4] ?? copy.page.stepMeta.assemblyInProgress;
		case 5:
			return copy.page.stepMeta.videoReady;
		default:
			return hasNarration
				? copy.page.stepMeta.scenesAndVoices
				: copy.page.stepMeta.scenesOnly;
	}
}
