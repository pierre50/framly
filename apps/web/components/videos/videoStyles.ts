"use client";

import { getVideoUiCopy } from "@framly/shared";
import type { AppLanguage, SceneStatus } from "@framly/shared";

export type VideoSurfaceTone =
	| "default"
	| "active"
	| "success"
	| "danger"
	| "muted";

export const videoSurfaceToneClasses: Record<VideoSurfaceTone, string> = {
	default: "border-border bg-card",
	active: "border-primary/25 bg-brand-soft/60 shadow-sm",
	success: "border-success/20 bg-reward-soft/60",
	danger: "border-destructive/25 bg-danger-soft",
	muted: "border-border bg-muted/20 opacity-60",
};

export function getSceneStatusLabel(language: AppLanguage) {
	return getVideoUiCopy(language).sceneStatus;
}

export const sceneStatusBadgeClasses: Record<SceneStatus, string> = {
	pending: "bg-surface-2 text-foreground/75",
	generating_audio: "bg-brand-soft text-primary",
	generating_image: "bg-brand-soft text-primary",
	generating_video: "bg-brand-soft text-primary",
	done: "bg-reward-soft text-success",
	error: "bg-danger-soft text-destructive",
};

export function getVideoToneFromSceneStatus(
	status: SceneStatus,
): VideoSurfaceTone {
	switch (status) {
		case "done":
			return "success";
		case "error":
			return "danger";
		case "pending":
			return "default";
		case "generating_audio":
		case "generating_image":
		case "generating_video":
			return "active";
		default:
			return "default";
	}
}

export function getAudioSceneStatus(
	scene: {
		audioUrl?: string | null;
		audioStale?: boolean;
		status?: SceneStatus;
	},
	isGeneratingOverride = false,
): SceneStatus {
	if (isGeneratingOverride || scene.status === "generating_audio") {
		return "generating_audio";
	}

	if (scene.status === "error") {
		return "error";
	}

	return scene.audioUrl ? "done" : "pending";
}

export function getAssetSceneStatus(
	scene: {
		imageUrl?: string | null;
		imageStale?: boolean;
		videoUrl?: string | null;
		videoStale?: boolean;
		status?: SceneStatus;
	},
	phase: "image" | "video",
	isGeneratingOverride = false,
): SceneStatus {
	const generatingStatus =
		phase === "image" ? "generating_image" : "generating_video";

	if (isGeneratingOverride || scene.status === generatingStatus) {
		return generatingStatus;
	}

	if (phase === "image") {
		if (scene.imageUrl) {
			return "done";
		}

		return scene.status === "error" ? "error" : "pending";
	}

	if (scene.videoUrl) {
		return "done";
	}

	return scene.status === "error" ? "error" : "pending";
}
