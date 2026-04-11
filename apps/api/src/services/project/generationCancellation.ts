import type { VideoScene, ProjectStatus } from "@framly/shared";
import { VIDEO_GENERATION_CANCEL_REQUESTED } from "@framly/shared";

export type GenerationPhase = "audio" | "images" | "videos";

const CANCELLED_MESSAGES: Record<GenerationPhase, string> = {
	audio: "Generation audio annulee. Tu peux reprendre quand tu veux.",
	images:
		"Generation des images annulee. Tu peux relancer les scenes manquantes.",
	videos:
		"Generation des videos annulee. Tu peux relancer les scenes manquantes.",
};

export function isVideoGenerationCancelRequested(
	errorMessage: string | null | undefined,
): boolean {
	return errorMessage === VIDEO_GENERATION_CANCEL_REQUESTED;
}

export function getGenerationPhaseFromStatus(
	status: string | null | undefined,
): GenerationPhase | null {
	switch (status) {
		case "generating_audio":
			return "audio";
		case "generating_images":
			return "images";
		case "generating_videos":
			return "videos";
		default:
			return null;
	}
}

export function inferGenerationPhase(
	status: string | null | undefined,
	scenes: VideoScene[],
): GenerationPhase | null {
	const fromStatus = getGenerationPhaseFromStatus(status);
	if (fromStatus) return fromStatus;

	if (scenes.some((scene) => scene.status === "generating_video")) {
		return "videos";
	}

	if (scenes.some((scene) => scene.status === "generating_image")) {
		return "images";
	}

	if (scenes.some((scene) => scene.status === "generating_audio")) {
		return "audio";
	}

	return null;
}

function getPostAudioStatus(scenes: VideoScene[]): ProjectStatus {
	const allAudioReady =
		scenes.length > 0 &&
		scenes.every((scene) => scene.audioUrl || scene.status === "error");

	return allAudioReady ? "audio_ready" : "pending";
}

function getPostImagesStatus(scenes: VideoScene[]): ProjectStatus {
	const allImagesReady =
		scenes.length > 0 &&
		scenes.every((scene) => scene.imageUrl || scene.status === "error");

	return allImagesReady ? "images_ready" : "audio_ready";
}

function getPostVideosStatus(scenes: VideoScene[]): ProjectStatus {
	const allVideosReady =
		scenes.length > 0 &&
		scenes.every(
			(scene) =>
				(scene.status === "done" && !!scene.videoUrl) || scene.status === "error",
		);

	return allVideosReady ? "videos_ready" : "images_ready";
}

export function buildCancelledGenerationState(
	phase: GenerationPhase,
	scenes: VideoScene[],
): {
	errorMessage: string;
	scenes: VideoScene[];
	status: ProjectStatus;
} {
	const nextScenes = scenes.map((scene) => {
		if (phase === "audio" && scene.status === "generating_audio") {
			return { ...scene, status: "pending" as const, errorMessage: null };
		}

		if (phase === "images" && scene.status === "generating_image") {
			return { ...scene, status: "pending" as const, errorMessage: null };
		}

		if (phase === "videos" && scene.status === "generating_video") {
			return { ...scene, status: "pending" as const, errorMessage: null };
		}

		return scene;
	});

	const status =
		phase === "audio"
			? getPostAudioStatus(nextScenes)
			: phase === "images"
				? getPostImagesStatus(nextScenes)
				: getPostVideosStatus(nextScenes);

	return {
		errorMessage: CANCELLED_MESSAGES[phase],
		scenes: nextScenes,
		status,
	};
}

export function buildInterruptedGenerationState(
	phase: GenerationPhase,
	scenes: VideoScene[],
	message: string,
): {
	errorMessage: string;
	scenes: VideoScene[];
	status: ProjectStatus;
} {
	const nextScenes = scenes.map((scene) => {
		if (phase === "audio" && scene.status === "generating_audio") {
			return { ...scene, status: "error" as const, errorMessage: message };
		}

		if (phase === "images" && scene.status === "generating_image") {
			return { ...scene, status: "error" as const, errorMessage: message };
		}

		if (phase === "videos" && scene.status === "generating_video") {
			return { ...scene, status: "error" as const, errorMessage: message };
		}

		return scene;
	});

	const status =
		phase === "audio"
			? getPostAudioStatus(nextScenes)
			: phase === "images"
				? getPostImagesStatus(nextScenes)
				: getPostVideosStatus(nextScenes);

	return {
		errorMessage: message,
		scenes: nextScenes,
		status,
	};
}
