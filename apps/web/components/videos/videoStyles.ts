"use client";

import type { SceneStatus } from "@framly/shared";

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

export const sceneStatusLabel: Record<SceneStatus, string> = {
	pending: "En attente",
	generating_audio: "Voix en cours…",
	generating_image: "Image en cours…",
	generating_video: "Vidéo en cours…",
	done: "Prête",
	error: "Erreur",
};

export const sceneStatusBadgeClasses: Record<SceneStatus, string> = {
	pending: "bg-surface-2 text-muted-foreground",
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
			return "muted";
		case "generating_audio":
		case "generating_image":
		case "generating_video":
			return "active";
		default:
			return "default";
	}
}
