import type { VideoScene } from "@framly/shared";
import { resolveImagePrompt, resolveVideoPrompt } from "./scenePrompts";

type LegacyScene = Partial<VideoScene> & {
	promptImage?: string | null;
	promptVideo?: string | null;
	image_prompt?: string | null;
	video_prompt?: string | null;
	audio_url?: string | null;
	image_url?: string | null;
	video_url?: string | null;
	error_message?: string | null;
	audio_duration_seconds?: number | null;
	narration_fit_status?: VideoScene["narrationFitStatus"] | null;
	narration_fit_attempts?: number | null;
	audio_stale?: boolean | null;
	image_stale?: boolean | null;
	video_stale?: boolean | null;
};

export function normalizeScene(scene: LegacyScene): VideoScene {
	const narration = scene.narration ?? "";
	const rawImagePrompt =
		scene.imagePrompt ?? scene.promptImage ?? scene.image_prompt ?? null;
	const rawVideoPrompt =
		scene.videoPrompt ?? scene.promptVideo ?? scene.video_prompt ?? null;
	return {
		id: scene.id ?? "",
		order: scene.order ?? 0,
		narration,
		imagePrompt:
			rawImagePrompt ??
			resolveImagePrompt({
				narration,
				imagePrompt: null,
			}),
		videoPrompt:
			rawVideoPrompt ??
			resolveVideoPrompt({
				narration,
				imagePrompt: rawImagePrompt,
				videoPrompt: null,
			}),
		duration: scene.duration ?? 5,
		audioUrl: scene.audioUrl ?? scene.audio_url ?? null,
		audioDurationSeconds:
			scene.audioDurationSeconds ?? scene.audio_duration_seconds ?? null,
		narrationFitStatus:
			scene.narrationFitStatus ?? scene.narration_fit_status ?? null,
		narrationFitAttempts:
			scene.narrationFitAttempts ?? scene.narration_fit_attempts ?? null,
		audioStale: scene.audioStale ?? scene.audio_stale ?? false,
		imageStale: scene.imageStale ?? scene.image_stale ?? false,
		videoStale: scene.videoStale ?? scene.video_stale ?? false,
		imageUrl: scene.imageUrl ?? scene.image_url ?? null,
		videoUrl: scene.videoUrl ?? scene.video_url ?? null,
		status: scene.status ?? "pending",
		errorMessage: scene.errorMessage ?? scene.error_message ?? null,
	};
}

export function normalizeScenes(scenes: unknown): VideoScene[] {
	if (!Array.isArray(scenes)) return [];
	return scenes.map((scene) => normalizeScene((scene ?? {}) as LegacyScene));
}
