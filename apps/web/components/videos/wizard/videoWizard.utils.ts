"use client";

import {
	type DecomposedScene,
	type getVideoUiCopy,
	type Project,
	type ProjectDirtyStep,
	type ProjectStatus,
	type TargetDurationOption,
} from "@framly/shared";

export type VideoStep = 0 | 1 | 2 | 3 | 4;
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
		activeIndex: 3,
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
	void hasNarration;
	void isScenesStepReady;

	if (project.status === "setup_draft") return 1;

	if (
		project.status === "done" ||
		project.status === "assembling" ||
		project.status === "videos_ready" ||
		(project.status === "error" &&
			project.scenes.some((scene) => scene.status === "done" && !!scene.videoUrl))
	) {
		return 4;
	}

	if (project.status === "generating_storyboard") return 1;
	if (project.status === "storyboard_ready") return 2;
	if (project.status === "decomposing") return 2;

	return 3;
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
		return viewedStep < 3 ? "active" : "draft";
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
				title: copy.steps[2] ?? "Scènes",
				subtitle: undefined,
			};
		case 4:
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
	void hasNarration;
	switch (step) {
		case 1:
			return copy.steps[1] ?? "Storyboard";
		case 2:
		case 3:
			return copy.steps[2] ?? "Scènes";
		case 4:
			return copy.page.stepMeta.videoReady;
		default:
			return copy.steps[2] ?? "Scènes";
	}
}
