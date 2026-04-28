"use client";

import {
	type DecomposedScene,
	type getVideoUiCopy,
	normalizeVideoVisualStyle,
	type Project,
	type ProjectDirtyStep,
	type ProjectStatus,
	type TargetDurationOption,
} from "@framly/shared";

export type VideoStep = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type WizardViewMode = "active" | "review" | "draft";

const TARGET_DURATION_PRESETS: TargetDurationOption[] = [15, 30, 45, 60];

function getFinalStepMeta(
	status: ProjectStatus,
	copy: ReturnType<typeof getVideoUiCopy>,
	counts: {
		total: number;
		videosReady: number;
	},
) {
	void counts;
	return {
		activeIndex: 5,
		title:
			status === "done"
				? copy.page.stepMeta.videoReady
				: status === "error"
					? copy.page.stepMeta.assemblyFailed
					: copy.page.stepMeta.assemblyInProgress,
		subtitle:
			status === "done"
				? copy.page.stepMeta.finalVideoAvailable
				: status === "error"
					? copy.page.stepMeta.assemblyFailedSubtitle
					: copy.page.stepMeta.assemblingScenes,
	};
}

export function getVisibleStep(step: VideoStep): VideoStep {
	return step;
}

export function inferTargetDurationSeconds(project: Project): TargetDurationOption {
	const explicitDuration = project.targetDurationSeconds;
	if (explicitDuration && TARGET_DURATION_PRESETS.includes(explicitDuration)) {
		return explicitDuration;
	}

	const totalDuration = project.scenes.reduce(
		(sum, scene) => sum + (scene.duration ?? 5),
		0,
	);

	return TARGET_DURATION_PRESETS.reduce((closest, current) =>
		Math.abs(current - totalDuration) < Math.abs(closest - totalDuration)
			? current
			: closest,
	);
}

export function toDecomposedScene(
	scene: Project["scenes"][number],
): DecomposedScene {
	return {
		id: scene.id,
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId ?? null,
		characterIds: scene.characterIds ?? [],
		narration: scene.narration,
		sceneKeyword: scene.sceneKeyword ?? null,
		visualSubject: scene.visualSubject ?? null,
		discoveryPoint: scene.discoveryPoint ?? null,
		motionBeat: scene.motionBeat ?? null,
		locationAnchor: scene.locationAnchor ?? null,
		transitionType: scene.transitionType ?? null,
		sceneSignals: scene.sceneSignals ?? null,
		imagePrompt: scene.imagePrompt,
		videoPrompt: scene.videoPrompt,
		duration: scene.duration ?? 5,
		promptQualityScore: scene.promptQualityScore ?? null,
		promptQualityWarnings: scene.promptQualityWarnings ?? null,
		promptRepairApplied: scene.promptRepairApplied ?? null,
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
	scenes: Project["scenes"],
	imagePrompts: string[],
	videoPrompts: string[],
): DecomposedScene[] {
	return scenes.map((scene, index) => ({
		id: scene.id,
		order: scene.order,
		storyboardSceneId: scene.storyboardSceneId ?? null,
		characterIds: scene.characterIds ?? [],
		narration: scene.narration,
		sceneKeyword: scene.sceneKeyword ?? null,
		visualSubject: scene.visualSubject ?? null,
		discoveryPoint: scene.discoveryPoint ?? null,
		motionBeat: scene.motionBeat ?? null,
		locationAnchor: scene.locationAnchor ?? null,
		transitionType: scene.transitionType ?? null,
		sceneSignals: scene.sceneSignals ?? null,
		imagePrompt: imagePrompts[index] ?? scene.imagePrompt,
		videoPrompt: videoPrompts[index] ?? scene.videoPrompt,
		duration: scene.duration ?? 5,
		promptQualityScore: scene.promptQualityScore ?? null,
		promptQualityWarnings: scene.promptQualityWarnings ?? null,
		promptRepairApplied: scene.promptRepairApplied ?? null,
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
	project: Project,
	hasNarration: boolean,
	isScenesStepReady: boolean,
): Exclude<VideoStep, 0> {
	const usesSingleImage =
		normalizeVideoVisualStyle(project.briefAnalysis?.visualStyle ?? "none") === "street_interview";
	const requiredImageScenes = usesSingleImage
		? project.scenes.slice(0, 1)
		: project.scenes;
	const hasRequiredImagesReady =
		requiredImageScenes.length > 0 &&
		requiredImageScenes.every(
			(scene) =>
				(!!scene.imageUrl && !scene.imageStale) || scene.status === "error",
		) &&
		requiredImageScenes.some((scene) => !!scene.imageUrl && !scene.imageStale);

	if (project.status === "setup_draft") return 1;
	if (project.status === "done") return 6;
	if (project.status === "assembling") return 6;
	if (project.status === "videos_ready") return 6;
	if (
		project.status === "error" &&
		project.scenes.some((scene) => scene.status === "done" && !!scene.videoUrl)
	) {
		return 6;
	}
	if (
		project.status === "error" &&
		project.scenes.some(
			(scene) =>
				scene.status === "error" && !!scene.imageUrl && !scene.imageStale,
		)
	) {
		return 5;
	}
	if (
		project.status === "generating_videos" ||
		project.scenes.some(
			(scene) =>
				scene.status === "generating_video" ||
				scene.status === "done" ||
				!!scene.videoUrl,
		)
	) {
		return 5;
	}
	if (hasRequiredImagesReady) {
		return 5;
	}
	if (
		project.status === "images_ready" ||
		project.status === "audio_ready" ||
		project.status === "generating_images" ||
		project.scenes.some(
			(scene) => scene.status === "generating_image" || !!scene.imageUrl,
		) ||
		(project.scenes.length > 0 &&
			project.scenes.every(
				(scene) => !!scene.imageUrl || scene.status === "error",
			))
	) {
		return 4;
	}
	if (
		project.status === "generating_audio" ||
		project.scenes.some((scene) => scene.status === "generating_audio")
	) {
		return 3;
	}

	if (!hasNarration) {
		const hasExplicitlyValidatedScenes = (project.lastVisitedStep ?? 1) >= 4;
		return isScenesStepReady && hasExplicitlyValidatedScenes ? 4 : 3;
	}

	if (project.status === "storyboard_ready") {
		return 2;
	}

	return isScenesStepReady ? 4 : 3;
}

export function getViewMode(
	viewedStep: VideoStep,
	_currentProjectStep: Exclude<VideoStep, 0>,
	hasDraftChanges: boolean,
	dirtyFromStep: ProjectDirtyStep | null,
): WizardViewMode {
	if (viewedStep === 0) {
		return "review";
	}

	if (hasDraftChanges && dirtyFromStep) {
		const firstDirtyVisibleStep =
			dirtyFromStep === 1
				? 3
				: dirtyFromStep === 2
					? 4
					: dirtyFromStep === 3
						? 5
						: 6;
		return viewedStep < firstDirtyVisibleStep ? "active" : "draft";
	}

	return "active";
}

export function getPreviousViewedStep(params: {
	currentStep: VideoStep;
	projectStep: Exclude<VideoStep, 0>;
}): VideoStep {
	const { currentStep } = params;

	if (currentStep <= 1) {
		return 0;
	}

	return (currentStep - 1) as VideoStep;
}

export function getStepMeta(
	step: VideoStep,
	status: ProjectStatus,
	hasNarration: boolean,
	copy: ReturnType<typeof getVideoUiCopy>,
	counts: {
		audioReady: number;
		imagesReady: number;
		imageTotal: number;
		videosReady: number;
		videoTotal: number;
	},
) {
	switch (step) {
		case 1:
			return {
				activeIndex: 0,
				title: copy.page.productionSettingsTitle,
				subtitle: copy.page.productionSettingsSubtitle,
			};
		case 2:
			return {
				activeIndex: 1,
				title: copy.steps[1] ?? "Storyboard",
				subtitle: undefined,
			};
		case 3:
			return {
				activeIndex: 2,
				title: hasNarration
					? copy.page.stepMeta.scenesAndVoices
					: copy.page.stepMeta.scenesOnly,
				subtitle: hasNarration
					? copy.page.stepMeta.scenesAndVoicesSubtitle
					: copy.page.stepMeta.scenesOnlySubtitle,
			};
		case 4:
			return {
				activeIndex: 3,
				title:
					counts.imagesReady >= counts.imageTotal || status === "images_ready"
						? copy.page.stepMeta.imagesReady
						: status === "generating_images"
							? copy.page.stepMeta.generatingImages
							: copy.page.stepMeta.preparingImages,
				subtitle: copy.page.stepMeta.imagesGenerated(
					counts.imagesReady,
					counts.imageTotal,
				),
			};
		case 5:
			return {
				activeIndex: 4,
				title:
					counts.videosReady >= counts.videoTotal || status === "videos_ready"
						? copy.page.stepMeta.videosReady
						: copy.page.stepMeta.generatingVideos,
				subtitle: copy.page.stepMeta.videosGenerated(
					counts.videosReady,
					counts.videoTotal,
				),
			};
		case 6:
			return getFinalStepMeta(status, copy, {
				total: counts.videoTotal,
				videosReady: counts.videosReady,
			});
		default:
			return {
				activeIndex: 0,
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
			return copy.steps[1] ?? "Storyboard";
		case 2:
			return hasNarration
				? copy.page.stepMeta.scenesAndVoices
				: copy.page.stepMeta.scenesOnly;
		case 3:
			return copy.steps[3] ?? copy.page.stepMeta.imagesReady;
		case 4:
			return copy.steps[4] ?? copy.page.stepMeta.videosReady;
		case 5:
			return copy.steps[5] ?? copy.page.stepMeta.assemblyInProgress;
		case 6:
			return copy.page.stepMeta.videoReady;
		default:
			return hasNarration
				? copy.page.stepMeta.scenesAndVoices
				: copy.page.stepMeta.scenesOnly;
	}
}
