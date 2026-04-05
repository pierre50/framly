import type { VideoScene, VideoStatus } from "@framly/shared";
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

function getPostAudioStatus(scenes: VideoScene[]): VideoStatus {
	const allAudioReady =
		scenes.length > 0 &&
		scenes.every((scene) => scene.audioUrl || scene.status === "error");

	return allAudioReady ? "audio_ready" : "pending";
}

function getPostImagesStatus(scenes: VideoScene[]): VideoStatus {
	const allImagesReady =
		scenes.length > 0 &&
		scenes.every((scene) => scene.imageUrl || scene.status === "error");

	return allImagesReady ? "images_ready" : "audio_ready";
}

function getPostVideosStatus(scenes: VideoScene[]): VideoStatus {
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
	status: VideoStatus;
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
