import type { VideoScene } from "@framly/shared";
import {
	resolveImagePrompt,
	resolveVideoPrompt,
} from "../../ai/project/prompts/scenePrompts";

type LegacyScene = Partial<VideoScene> & {
	promptImage?: string | null;
	promptVideo?: string | null;
	image_prompt?: string | null;
	video_prompt?: string | null;
	image_prompt_display?: string | null;
	video_prompt_display?: string | null;
	audio_url?: string | null;
	image_url?: string | null;
	video_url?: string | null;
	error_message?: string | null;
	audio_duration_seconds?: number | null;
	narration_fit_status?: VideoScene["narrationFitStatus"] | null;
	narration_fit_attempts?: number | null;
	scene_keyword?: string | null;
	visual_subject?: string | null;
	discovery_point?: string | null;
	motion_beat?: string | null;
	location_anchor?: string | null;
	transition_type?: VideoScene["transitionType"] | null;
	scene_signals?: VideoScene["sceneSignals"] | null;
	prompt_quality_score?: number | null;
	prompt_quality_warnings?: string[] | null;
	prompt_repair_applied?: boolean | null;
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
		storyboardSceneId: (scene as VideoScene).storyboardSceneId ?? null,
		characterIds: Array.isArray((scene as VideoScene).characterIds)
			? ((scene as VideoScene).characterIds ?? []).filter(Boolean)
			: [],
		narration,
		sceneKeyword: scene.sceneKeyword ?? scene.scene_keyword ?? null,
		visualSubject: scene.visualSubject ?? scene.visual_subject ?? null,
		discoveryPoint: scene.discoveryPoint ?? scene.discovery_point ?? null,
		motionBeat: scene.motionBeat ?? scene.motion_beat ?? null,
		locationAnchor: scene.locationAnchor ?? scene.location_anchor ?? null,
		transitionType: scene.transitionType ?? scene.transition_type ?? null,
		sceneSignals: scene.sceneSignals ?? scene.scene_signals ?? null,
		imagePrompt:
			rawImagePrompt ??
			resolveImagePrompt({
				narration,
				imagePrompt: null,
				transitionType: scene.transitionType ?? scene.transition_type ?? null,
			}),
		videoPrompt:
			rawVideoPrompt ??
			resolveVideoPrompt({
				narration,
				imagePrompt: rawImagePrompt,
				videoPrompt: null,
				transitionType: scene.transitionType ?? scene.transition_type ?? null,
			}),
		duration: scene.duration ?? 5,
		promptQualityScore:
			scene.promptQualityScore ?? scene.prompt_quality_score ?? null,
		promptQualityWarnings:
			scene.promptQualityWarnings ?? scene.prompt_quality_warnings ?? null,
		promptRepairApplied:
			scene.promptRepairApplied ?? scene.prompt_repair_applied ?? null,
		audioUrl: scene.audioUrl ?? scene.audio_url ?? null,
		audioDurationSeconds:
			scene.audioDurationSeconds ?? scene.audio_duration_seconds ?? null,
		narrationFitStatus:
			scene.narrationFitStatus ?? scene.narration_fit_status ?? null,
		narrationFitAttempts:
			scene.narrationFitAttempts ?? scene.narration_fit_attempts ?? null,
		imageSource: (scene as VideoScene).imageSource ?? null,
		videoSource: (scene as VideoScene).videoSource ?? null,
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
