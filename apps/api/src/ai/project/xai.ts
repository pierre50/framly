import type { SceneDurationOption } from "@framly/shared";

export const XAI_API_BASE_URL = "https://api.x.ai/v1";

export const XAI_IMAGE_MODEL = "grok-imagine-image";
export const XAI_TTS_MODEL = "xai-tts-sal";
export const XAI_TTS_VOICE_ID = "sal";
export const XAI_VIDEO_MODEL = "grok-imagine-video";

export const XAI_IMAGE_GENERATIONS_API_URL =
	`${XAI_API_BASE_URL}/images/generations`;
export const XAI_TTS_API_URL = `${XAI_API_BASE_URL}/tts`;
export const XAI_VIDEO_GENERATIONS_API_URL =
	`${XAI_API_BASE_URL}/videos/generations`;
export function getXAIVideoStatusApiUrl(requestId: string): string {
	return `${XAI_API_BASE_URL}/videos/${requestId}`;
}

export const XAI_VIDEO_POLL_INTERVAL_MS = 5_000;
export const XAI_VIDEO_POLL_TIMEOUT_MS = 10 * 60 * 1000;

export function resolveXAIImageResolution(lowQuality: boolean): "1k" | "2k" {
	return lowQuality ? "1k" : "2k";
}

export function resolveXAIVideoResolution(
	lowQuality: boolean,
): "480p" | "720p" {
	return lowQuality ? "480p" : "720p";
}

export function mapXAIVideoDuration(duration: SceneDurationOption): number {
	return Math.min(15, Math.max(1, Math.round(duration)));
}
