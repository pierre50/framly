import { randomUUID } from "node:crypto";
import { fal } from "@fal-ai/client";
import {
	getAmbienceTrackById,
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectLanguage,
	type ProjectOutputLanguage,
	VIDEO_GENERATION_CANCEL_REQUESTED,
	type VideoCharacter,
	type VideoScene,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";
import {
	generateImage,
	type ImageGenerationProvider,
	MODEL_TEXT_TO_IMAGE,
	OPENAI_IMAGE_MODEL,
	XAI_IMAGE_MODEL,
} from "../../ai/project/generateImage";
import {
	FAL_KLING_MODEL_HQ,
	FAL_KLING_MODEL_LQ,
	generateVideo,
	getModerationErrorMessage,
	isModerationError,
	OPENAI_VIDEO_MODEL_HQ,
	OPENAI_VIDEO_MODEL_LQ,
	sanitizePromptForModeration,
	type VideoGenerationProvider,
} from "../../ai/project/generateVideo";
import { resolveFinalVideoPrompt } from "../../ai/project/prompts/finalScenePrompts";
import { resolveImagePrompt } from "../../ai/project/prompts/scenePrompts";
import { XAI_VIDEO_MODEL } from "../../ai/project/xai";
import {
	type AssembleScene,
	assembleAndStore,
} from "../project/assemble.service";
import { generateAndStoreNarrationAudio } from "../project/audio.service";
import {
	buildCancelledGenerationState,
	type GenerationPhase,
	inferGenerationPhase,
	isVideoGenerationCancelRequested,
} from "../project/generationCancellation";
import { translateNarrationScenes } from "../project/narrationTranslation.service";
import { createProjectAiCall } from "../project/projectAiCallStore";
import { normalizeProjectBriefAnalysis } from "../project/project.mapper";
import { normalizeScenes } from "../project/sceneNormalization";
import {
	finalizeProjectJob,
	heartbeatProjectJob,
	markProjectJobProcessing,
} from "./projectJobStore";
import { getProjectQueue } from "./projectQueue";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeWriteQueue() {
	let chain: Promise<void> = Promise.resolve();
	return async function enqueue(fn: () => Promise<void>): Promise<void> {
		const next = chain.then(fn);
		chain = next.catch(() => {});
		await next;
	};
}

async function updateSceneInDb(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	await fastify.supabase.from("projects").update({ scenes }).eq("id", videoId);
}

async function createFinalVideoVersion(
	fastify: FastifyInstance,
	videoId: string,
	videoUrl: string,
	language: ProjectOutputLanguage,
) {
	const { data: latest, error: fetchError } = await fastify.supabase
		.from("videos")
		.select("version_number")
		.eq("project_id", videoId)
		.order("version_number", { ascending: false })
		.limit(1)
		.maybeSingle();

	if (fetchError) throw fetchError;

	const { error } = await fastify.supabase.from("videos").insert({
		project_id: videoId,
		video_url: videoUrl,
		version_number: (latest?.version_number ?? 0) + 1,
		language,
	});

	if (error) throw error;
}

async function uploadGeneratedImage(
	fastify: FastifyInstance,
	storagePath: string,
	buffer: Buffer,
	contentType: string,
): Promise<string> {
	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, buffer, {
			contentType,
			upsert: true,
		});

	if (error) throw error;

	const { data } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	// Keep a stable storage path for scene images, but version the public URL so
	// the web preview reloads fresh bytes after an upserted regeneration.
	return `${data.publicUrl}?v=${Date.now()}`;
}

async function uploadGeneratedVideo(
	fastify: FastifyInstance,
	storagePath: string,
	buffer: Buffer,
	contentType: string,
): Promise<string> {
	const { error } = await fastify.supabase.storage
		.from("videos")
		.upload(storagePath, buffer, {
			contentType,
			upsert: true,
		});

	if (error) throw error;

	const { data } = fastify.supabase.storage
		.from("videos")
		.getPublicUrl(storagePath);

	// Keep a stable storage path for generated scene videos, but version the
	// public URL so thumbnails and open previews reload after an upsert.
	return `${data.publicUrl}?v=${Date.now()}`;
}

function resolveImageModel(provider: ImageGenerationProvider) {
	if (provider === "openai") return OPENAI_IMAGE_MODEL;
	if (provider === "grok") return XAI_IMAGE_MODEL;
	return MODEL_TEXT_TO_IMAGE;
}

function resolveVideoModel(
	provider: VideoGenerationProvider,
	lowQuality: boolean,
) {
	if (provider === "openai") {
		return lowQuality ? OPENAI_VIDEO_MODEL_LQ : OPENAI_VIDEO_MODEL_HQ;
	}
	if (provider === "grok") {
		return XAI_VIDEO_MODEL;
	}
	return lowQuality ? FAL_KLING_MODEL_LQ : FAL_KLING_MODEL_HQ;
}

function resolveProjectLowQuality(lowQuality: boolean | null | undefined) {
	return lowQuality ?? true;
}

function normalizeOutputLanguages(
	value: unknown,
	sourceLanguage: ProjectLanguage,
): ProjectOutputLanguage[] {
	const languages = (Array.isArray(value) ? value : [sourceLanguage]).filter(
		(language): language is ProjectOutputLanguage =>
			language === "fr" || language === "en",
	);
	if (languages.length === 0) {
		return [sourceLanguage];
	}
	return Array.from(new Set(languages));
}

async function logMediaAiCall(
	fastify: FastifyInstance,
	input: {
		projectId: string;
		sceneId: string;
		step: "generate_image" | "generate_video";
		provider: ImageGenerationProvider | VideoGenerationProvider;
		model: string;
		prompt: string;
		status: "success" | "error";
		startedAt: Date;
		errorMessage?: string | null;
		requestPayload: Record<string, unknown>;
		responsePayload?: Record<string, unknown> | null;
		responseText?: string | null;
	},
) {
	const finishedAt = new Date();
	try {
		await createProjectAiCall(fastify, {
			projectId: input.projectId,
			sceneId: input.sceneId,
			traceGroupId: randomUUID(),
			step: input.step,
			provider: input.provider,
			model: input.model,
			status: input.status,
			latencyMs: finishedAt.getTime() - input.startedAt.getTime(),
			startedAt: input.startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			userPrompt: input.prompt,
			finalPrompt: input.prompt,
			requestPayload: input.requestPayload,
			responsePayload: input.responsePayload ?? null,
			responseText: input.responseText ?? null,
			errorMessage: input.errorMessage ?? null,
		});
	} catch (error) {
		fastify.log.warn({ error }, "Unable to persist AI media call log");
	}
}

async function cleanupPreviewAudio(
	fastify: FastifyInstance,
	userId: string,
	sceneIds: string[],
): Promise<void> {
	if (sceneIds.length === 0) return;

	const previewAudioPaths = sceneIds.map(
		(sceneId) => `preview/${userId}/audio/${sceneId}.mp3`,
	);

	const { error } = await fastify.supabase.storage
		.from("projects")
		.remove(previewAudioPaths);

	if (error) {
		fastify.log.warn(
			{ error, userId, sceneIds },
			"Impossible de supprimer les audios preview",
		);
	}
}

async function setProjectStatus(
	fastify: FastifyInstance,
	videoId: string,
	status: string,
	extra?: { error_message?: string | null },
) {
	await fastify.supabase
		.from("projects")
		.update({ status, ...extra })
		.eq("id", videoId);
}

async function syncImagePhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	const { data: videoMeta } = await fastify.supabase
		.from("projects")
		.select("audio_mode, has_draft_changes, dirty_from_step")
		.eq("id", videoId)
		.single();

	const fallbackStatus =
		(videoMeta?.audio_mode ?? "narration") === "none"
			? "pending"
			: "audio_ready";
	const hasReadyImages = scenes.some((scene) => !!scene.imageUrl);
	const allImagesReady =
		scenes.length > 0 &&
		scenes.every(
			(scene) =>
				(!!scene.imageUrl && !scene.imageStale) || scene.status === "error",
		);
	const allScenesErrored =
		scenes.length > 0 && scenes.every((scene) => scene.status === "error");
	const shouldAdvanceDraftToVideos =
		Boolean(videoMeta?.has_draft_changes) &&
		(videoMeta?.dirty_from_step ?? null) !== null &&
		Number(videoMeta?.dirty_from_step) <= 2 &&
		hasReadyImages;

	await fastify.supabase
		.from("projects")
		.update({
			status:
				allScenesErrored && !hasReadyImages
					? "error"
					: allImagesReady
						? "images_ready"
						: fallbackStatus,
			error_message: null,
			dirty_from_step: shouldAdvanceDraftToVideos ? 3 : undefined,
		})
		.eq("id", videoId);
}

async function syncAudioPhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	const { data: videoMeta } = await fastify.supabase
		.from("projects")
		.select("has_draft_changes, dirty_from_step")
		.eq("id", videoId)
		.single();

	const allAudioReady =
		scenes.length > 0 &&
		scenes.every(
			(scene) =>
				(scene.audioUrl && !scene.audioStale) || scene.status === "error",
		);
	const nonErroredScenes = scenes.filter((scene) => scene.status !== "error");
	const allVideosReadyForAssembly =
		nonErroredScenes.length > 0 &&
		nonErroredScenes.every((scene) => !!scene.videoUrl && !scene.audioStale);
	const shouldAdvanceDraftToAssembly =
		Boolean(videoMeta?.has_draft_changes) &&
		(videoMeta?.dirty_from_step ?? null) !== null &&
		Number(videoMeta?.dirty_from_step) <= 1 &&
		allVideosReadyForAssembly;

	await fastify.supabase
		.from("projects")
		.update({
			status: allAudioReady
				? allVideosReadyForAssembly
					? "videos_ready"
					: "audio_ready"
				: "pending",
			error_message: null,
			dirty_from_step: shouldAdvanceDraftToAssembly ? 4 : undefined,
		})
		.eq("id", videoId);
}

async function syncVideoPhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
) {
	const { data: videoMeta } = await fastify.supabase
		.from("projects")
		.select("has_draft_changes, dirty_from_step")
		.eq("id", videoId)
		.single();
	const imageScenes = scenes.filter(
		(scene) => scene.imageUrl && !scene.imageStale,
	);
	const hasReadyVideos = imageScenes.some(
		(scene) => scene.status === "done" && !!scene.videoUrl && !scene.videoStale,
	);
	const allVideosReady =
		imageScenes.length > 0 &&
		imageScenes.every(
			(scene) =>
				scene.status === "done" && !!scene.videoUrl && !scene.videoStale,
		);
	const allScenesErrored =
		imageScenes.length > 0 &&
		imageScenes.every((scene) => scene.status === "error");
	const shouldAdvanceDraftToAssembly =
		Boolean(videoMeta?.has_draft_changes) &&
		(videoMeta?.dirty_from_step ?? null) !== null &&
		Number(videoMeta?.dirty_from_step) <= 3 &&
		hasReadyVideos;

	await fastify.supabase
		.from("projects")
		.update({
			status:
				allScenesErrored && !hasReadyVideos
					? "error"
					: allVideosReady
						? "videos_ready"
						: "images_ready",
			error_message: null,
			dirty_from_step: shouldAdvanceDraftToAssembly ? 4 : undefined,
		})
		.eq("id", videoId);
}

async function isCancellationRequested(
	fastify: FastifyInstance,
	videoId: string,
): Promise<boolean> {
	const { data } = await fastify.supabase
		.from("projects")
		.select("error_message")
		.eq("id", videoId)
		.single();

	return isVideoGenerationCancelRequested(data?.error_message);
}

async function finalizeCancellation(
	fastify: FastifyInstance,
	videoId: string,
	phase: GenerationPhase,
	scenes: VideoScene[],
): Promise<void> {
	const cancelled = buildCancelledGenerationState(phase, scenes);

	await fastify.supabase
		.from("projects")
		.update({
			error_message: cancelled.errorMessage,
			scenes: cancelled.scenes,
			status: cancelled.status,
		})
		.eq("id", videoId);
}

// ─── Phase: audio ─────────────────────────────────────────────────────────────

async function runAudioPhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	sceneIds?: string[],
) {
	const { data: videoData } = await fastify.supabase
		.from("projects")
		.select(
			"scenes, prompt, template, tone, language, status, audio_mode, low_quality, voice_gender",
		)
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");
	if ((videoData.audio_mode ?? "narration") === "none") {
		if (videoData.status === "generating_audio") {
			await setProjectStatus(fastify, videoId, "pending");
		}
		return;
	}

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIds = sceneIds?.length ? new Set(sceneIds) : null;
	const lowQuality = resolveProjectLowQuality(videoData.low_quality);
	await setProjectStatus(fastify, videoId, "generating_audio");

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "audio", scenes);
		return;
	}

	const enqueue = makeWriteQueue();

	await Promise.allSettled(
		scenes.map(async (scene, i) => {
			if (targetedSceneIds && !targetedSceneIds.has(scene.id)) return;
			if (scene.audioUrl && !scene.audioStale) return;

			await enqueue(async () => {
				scenes[i] = {
					...scene,
					status: "generating_audio",
					errorMessage: null,
				};
				await updateSceneInDb(fastify, videoId, scenes);
			});

			try {
				const audio = await generateAndStoreNarrationAudio(
					fastify,
					userId,
					`${userId}/${videoId}/audio/${scene.id}.mp3`,
					scene.narration,
					scene.duration ?? 7,
					{
						language: videoData.language,
						tone: videoData.tone,
						voiceGender: videoData.voice_gender ?? "male",
						lowQuality,
						projectId: videoId,
						sceneId: scene.id,
					},
				);
				await enqueue(async () => {
					scenes[i] = {
						...scene,
						narration: audio.narration,
						audioUrl: audio.audioUrl,
						audioDurationSeconds: audio.audioDurationSeconds,
						narrationFitStatus: audio.narrationFitStatus,
						narrationFitAttempts: audio.narrationFitAttempts,
						audioStale: false,
						status: scene.videoUrl && !scene.videoStale ? "done" : "pending",
						errorMessage: null,
					};
					await updateSceneInDb(fastify, videoId, scenes);
				});
				fastify.log.info(`🎙  Scene ${scene.id} audio ready`);
			} catch (err) {
				fastify.log.error(err, `Scene ${scene.id} audio generation failed`);
				await enqueue(async () => {
					scenes[i] = {
						...scene,
						status: "error",
						errorMessage:
							err instanceof Error ? err.message : "Audio generation failed",
					};
					await updateSceneInDb(fastify, videoId, scenes);
				});
			}
		}),
	);

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "audio", scenes);
		return;
	}

	await syncAudioPhaseStatus(fastify, videoId, scenes);
}

// ─── Phase: images ────────────────────────────────────────────────────────────

async function runImagePhase(
	fastify: FastifyInstance,
	videoId: string,
	sceneIds?: string[],
	imageProvider?: ImageGenerationProvider,
) {
	const { data: videoData } = await fastify.supabase
		.from("projects")
		.select(
			"scenes, character, user_id, prompt, template, visual_style, cast_bible, continuity_bible, low_quality",
		)
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIds = sceneIds?.length ? new Set(sceneIds) : null;
	const lowQuality = resolveProjectLowQuality(videoData.low_quality);
	await setProjectStatus(fastify, videoId, "generating_images");

	const character: VideoCharacter = "none";
	const template =
		(videoData.template as VideoTemplate | null | undefined) ?? undefined;
	const visualStyle =
		(videoData.visual_style as VideoVisualStyle | null | undefined) ?? "none";
	const cast = Array.isArray(videoData.cast_bible)
		? videoData.cast_bible
				.map((profile) => normalizeCharacterProfile(profile))
				.filter((profile): profile is ProjectCharacterProfile =>
					Boolean(profile),
				)
		: [];
	const continuity = normalizeContinuityBible(videoData.continuity_bible);
	if (character !== "none") {
		fastify.log.info(`👤 Using character LoRA: ${character}`);
	}

	const enqueue = makeWriteQueue();

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "images", scenes);
		return;
	}

	if (
		!targetedSceneIds &&
		normalizeVideoVisualStyle(visualStyle) === "street_interview"
	) {
		const reusableScene = scenes.find(
			(scene) =>
				scene.imageUrl && !scene.imageStale && scene.status !== "error",
		);
		if (reusableScene?.imageUrl) {
			await enqueue(async () => {
				for (let i = 0; i < scenes.length; i++) {
					const scene = scenes[i];
					if (!scene || scene.status === "error") continue;
					if (scene.imageUrl && !scene.imageStale) continue;
					scenes[i] = {
						...scene,
						imageUrl: reusableScene.imageUrl,
						imageSource: reusableScene.imageSource ?? "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					};
				}
				await updateSceneInDb(fastify, videoId, scenes);
			});
			await syncImagePhaseStatus(fastify, videoId, scenes);
			return;
		}

		const anchorIndex = scenes.findIndex((scene) => scene.status !== "error");
		const anchorScene = anchorIndex >= 0 ? scenes[anchorIndex] : null;
		if (!anchorScene) {
			await syncImagePhaseStatus(fastify, videoId, scenes);
			return;
		}

		const provider = imageProvider ?? fastify.config.IMAGE_PROVIDER;
		const startedAt = new Date();
		const model = resolveImageModel(provider);
		const rawImagePrompt =
			anchorScene.imagePromptReady && anchorScene.imagePrompt
				? anchorScene.imagePrompt
				: resolveImagePrompt(anchorScene, {
						template,
						character,
						cast,
						continuity,
						sceneCharacterIds: anchorScene.characterIds,
						visualStyle,
						sourcePrompt: videoData.prompt ?? null,
					});
		const hasModerationRisk =
			anchorScene.promptQualityWarnings?.includes("moderation_risk");
		const resolvedImagePrompt = hasModerationRisk
			? sanitizePromptForModeration(rawImagePrompt)
			: rawImagePrompt;

		await enqueue(async () => {
			scenes[anchorIndex] = {
				...anchorScene,
				status: "generating_image",
				errorMessage: null,
			};
			await updateSceneInDb(fastify, videoId, scenes);
		});

		try {
			const imageAsset = await generateImage({
				imagePrompt: resolvedImagePrompt,
				fakeData: fastify.config.FAKE_DATA,
				character,
				provider,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				xaiApiKey: fastify.config.XAI_API_KEY,
				lowQuality,
			});
			if (await isCancellationRequested(fastify, videoId)) {
				await finalizeCancellation(fastify, videoId, "images", scenes);
				return;
			}
			const imageUrl = imageAsset.buffer
				? await uploadGeneratedImage(
						fastify,
						`${videoData.user_id}/${videoId}/images/${anchorScene.id}.png`,
						imageAsset.buffer,
						imageAsset.contentType ?? "image/png",
					)
				: imageAsset.url;
			if (!imageUrl) throw new Error("Aucune image générée");
			await enqueue(async () => {
				for (let i = 0; i < scenes.length; i++) {
					const scene = scenes[i];
					if (!scene || scene.status === "error") continue;
					scenes[i] = {
						...scene,
						imagePrompt:
							scene.id === anchorScene.id
								? resolvedImagePrompt
								: scene.imagePrompt,
						imageUrl,
						imageSource: "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					};
				}
				await logMediaAiCall(fastify, {
					projectId: videoId,
					sceneId: anchorScene.id,
					step: "generate_image",
					provider,
					model,
					prompt: resolvedImagePrompt,
					status: "success",
					startedAt,
					requestPayload: {
						model,
						prompt: resolvedImagePrompt,
						provider,
						imageSize:
							provider === "fal"
								? "540x960"
								: provider === "grok"
									? lowQuality
										? "1k 9:16"
										: "2k 9:16"
									: "1024x1536",
						lowQuality,
						reuseAcrossScenes: true,
					},
					responsePayload: {
						assetUrl: imageUrl,
						contentType: imageAsset.contentType ?? null,
						source: imageAsset.buffer ? "buffer" : "url",
					},
				});
				await updateSceneInDb(fastify, videoId, scenes);
			});
		} catch (err) {
			if (await isCancellationRequested(fastify, videoId)) {
				await finalizeCancellation(fastify, videoId, "images", scenes);
				return;
			}
			const message =
				err instanceof Error ? err.message : "Image generation failed";
			await logMediaAiCall(fastify, {
				projectId: videoId,
				sceneId: anchorScene.id,
				step: "generate_image",
				provider,
				model,
				prompt: resolvedImagePrompt,
				status: "error",
				startedAt,
				errorMessage: message,
				requestPayload: {
					model,
					prompt: resolvedImagePrompt,
					provider,
					imageSize:
						provider === "fal"
							? "540x960"
							: provider === "grok"
								? lowQuality
									? "1k 9:16"
									: "2k 9:16"
								: "1024x1536",
					lowQuality,
					reuseAcrossScenes: true,
				},
			});
			await enqueue(async () => {
				scenes[anchorIndex] = {
					...anchorScene,
					status: "error",
					errorMessage: message,
				};
				await updateSceneInDb(fastify, videoId, scenes);
			});
		}

		await syncImagePhaseStatus(fastify, videoId, scenes);
		return;
	}

	await Promise.allSettled(
		scenes.map(async (scene, i) => {
			if (targetedSceneIds && !targetedSceneIds.has(scene.id)) return;
			if (scene.status === "error") return;
			if (!targetedSceneIds && scene.imageUrl && !scene.imageStale) return;

			const provider = imageProvider ?? fastify.config.IMAGE_PROVIDER;
			const startedAt = new Date();
			const model = resolveImageModel(provider);
			const rawImagePrompt =
				scene.imagePromptReady && scene.imagePrompt
					? scene.imagePrompt
					: resolveImagePrompt(scene, {
							template,
							character,
							cast,
							continuity,
							sceneCharacterIds: scene.characterIds,
							visualStyle,
							sourcePrompt: videoData.prompt ?? null,
						});
			const hasModerationRisk =
				scene.promptQualityWarnings?.includes("moderation_risk");
			const resolvedImagePrompt = hasModerationRisk
				? sanitizePromptForModeration(rawImagePrompt)
				: rawImagePrompt;

			await enqueue(async () => {
				scenes[i] = {
					...scene,
					status: "generating_image",
					errorMessage: null,
				};
				await updateSceneInDb(fastify, videoId, scenes);
			});

			try {
				const imageAsset = await generateImage({
					imagePrompt: resolvedImagePrompt,
					fakeData: fastify.config.FAKE_DATA,
					character,
					provider,
					openaiApiKey: fastify.config.OPENAI_API_KEY,
					xaiApiKey: fastify.config.XAI_API_KEY,
					lowQuality,
				});
				if (await isCancellationRequested(fastify, videoId)) return;
				const imageUrl = imageAsset.buffer
					? await uploadGeneratedImage(
							fastify,
							`${videoData.user_id}/${videoId}/images/${scene.id}.png`,
							imageAsset.buffer,
							imageAsset.contentType ?? "image/png",
						)
					: imageAsset.url;
				if (!imageUrl) throw new Error("Aucune image générée");
				await enqueue(async () => {
					scenes[i] = {
						...scene,
						imagePrompt: resolvedImagePrompt,
						imageUrl,
						imageSource: "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					};
					await logMediaAiCall(fastify, {
						projectId: videoId,
						sceneId: scene.id,
						step: "generate_image",
						provider,
						model,
						prompt: resolvedImagePrompt,
						status: "success",
						startedAt,
						requestPayload: {
							model,
							prompt: resolvedImagePrompt,
							provider,
							imageSize:
								provider === "fal"
									? "540x960"
									: provider === "grok"
										? lowQuality
											? "1k 9:16"
											: "2k 9:16"
										: "1024x1536",
							lowQuality,
						},
						responsePayload: {
							assetUrl: imageUrl,
							contentType: imageAsset.contentType ?? null,
							source: imageAsset.buffer ? "buffer" : "url",
						},
					});
					await updateSceneInDb(fastify, videoId, scenes);
				});
				fastify.log.info(`🖼  Scene ${scene.id} image ready`);
			} catch (err) {
				if (await isCancellationRequested(fastify, videoId)) return;
				const message =
					err instanceof Error ? err.message : "Image generation failed";
				await logMediaAiCall(fastify, {
					projectId: videoId,
					sceneId: scene.id,
					step: "generate_image",
					provider,
					model,
					prompt: resolvedImagePrompt,
					status: "error",
					startedAt,
					errorMessage: message,
					requestPayload: {
						model,
						prompt: resolvedImagePrompt,
						provider,
						imageSize:
							provider === "fal"
								? "540x960"
								: provider === "grok"
									? lowQuality
										? "1k 9:16"
										: "2k 9:16"
									: "1024x1536",
						lowQuality,
					},
				});
				fastify.log.error(err, `Scene ${scene.id} image generation failed`);
				await enqueue(async () => {
					scenes[i] = { ...scene, status: "error", errorMessage: message };
					await updateSceneInDb(fastify, videoId, scenes);
				});
			}
		}),
	);

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "images", scenes);
		return;
	}

	await syncImagePhaseStatus(fastify, videoId, scenes);
}

// ─── Phase: videos ────────────────────────────────────────────────────────────

async function runVideoPhase(
	fastify: FastifyInstance,
	videoId: string,
	sceneIds?: string[],
) {
	const { data: videoData } = await fastify.supabase
		.from("projects")
		.select("scenes, user_id, language, low_quality, visual_style, brief_analysis")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIdSet = sceneIds?.length ? new Set(sceneIds) : null;
	const lowQuality = resolveProjectLowQuality(videoData.low_quality);
	const visualStyle =
		(videoData.visual_style as VideoVisualStyle | null | undefined) ?? "none";
	const briefAnalysis =
		normalizeProjectBriefAnalysis(videoData.brief_analysis);

	if (fastify.config.FAKE_DATA === "true") {
		await setProjectStatus(fastify, videoId, "generating_videos");

		for (let i = 0; i < scenes.length; i++) {
			// biome-ignore lint/style/noNonNullAssertion: array bounded by length
			const scene = scenes[i]!;
			if (targetedSceneIdSet && !targetedSceneIdSet.has(scene.id)) continue;
			if (!scene.imageUrl) continue;
			if (
				!targetedSceneIdSet &&
				scene.status === "done" &&
				scene.videoUrl &&
				!scene.videoStale
			)
				continue;
			scenes[i] = { ...scene, status: "generating_video", errorMessage: null };
			await updateSceneInDb(fastify, videoId, scenes);

			const provider = fastify.config.VIDEO_PROVIDER;
			const startedAt = new Date();
			const model = resolveVideoModel(provider, lowQuality);
			const resolvedVideoPrompt = resolveFinalVideoPrompt({
				scene,
				visualStyle,
				briefAnalysis,
				language:
					(videoData.language as ProjectLanguage | null | undefined) ?? "fr",
			});
			const videoAsset = await generateVideo({
				imageUrl: scene.imageUrl ?? "",
				duration: scene.duration ?? 7,
				fakeData: fastify.config.FAKE_DATA,
				videoPrompt: resolvedVideoPrompt,
				provider,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				xaiApiKey: fastify.config.XAI_API_KEY,
				lowQuality,
				cancellationRequested: () => isCancellationRequested(fastify, videoId),
			});
			if (await isCancellationRequested(fastify, videoId)) break;
			const videoUrl = videoAsset.buffer
				? await uploadGeneratedVideo(
						fastify,
						`${videoData.user_id}/${videoId}/videos/${scene.id}.mp4`,
						videoAsset.buffer,
						videoAsset.contentType ?? "video/mp4",
					)
				: videoAsset.url;
			if (!videoUrl) throw new Error("Aucune vidéo générée");
			scenes[i] = {
				...scene,
				videoUrl,
				videoSource: "generated",
				videoStale: false,
				status: "done",
				errorMessage: null,
			};
			await logMediaAiCall(fastify, {
				projectId: videoId,
				sceneId: scene.id,
				step: "generate_video",
				provider,
				model,
				prompt: resolvedVideoPrompt,
				status: "success",
				startedAt,
				requestPayload: {
					model,
					prompt: resolvedVideoPrompt,
					provider,
					duration: scene.duration ?? 7,
					imageUrl: scene.imageUrl,
					lowQuality,
				},
				responsePayload: {
					assetUrl: videoUrl,
					contentType: videoAsset.contentType ?? null,
					source: videoAsset.buffer ? "buffer" : "url",
				},
			});
			await updateSceneInDb(fastify, videoId, scenes);
		}

		if (await isCancellationRequested(fastify, videoId)) {
			await finalizeCancellation(fastify, videoId, "videos", scenes);
			return;
		}

		await syncVideoPhaseStatus(fastify, videoId, scenes);
		return;
	}

	await setProjectStatus(fastify, videoId, "generating_videos");

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "videos", scenes);
		return;
	}

	const enqueue = makeWriteQueue();

	await Promise.allSettled(
		scenes.map(async (scene, i) => {
			if (targetedSceneIdSet && !targetedSceneIdSet.has(scene.id)) return;
			if (!scene.imageUrl) return;
			if (scene.status === "done" && scene.videoUrl && !scene.videoStale)
				return;

			const provider = fastify.config.VIDEO_PROVIDER;
			const startedAt = new Date();
			const model = resolveVideoModel(provider, lowQuality);

			await enqueue(async () => {
				scenes[i] = {
					...scene,
					status: "generating_video",
					errorMessage: null,
				};
				await updateSceneInDb(fastify, videoId, scenes);
			});

			const hasModerationRisk =
				scene.promptQualityWarnings?.includes("moderation_risk");
			const resolvedVideoPrompt = resolveFinalVideoPrompt({
				scene,
				visualStyle,
				briefAnalysis,
				language:
					(videoData.language as ProjectLanguage | null | undefined) ?? "fr",
			});
			const safeVideoPrompt =
				hasModerationRisk && resolvedVideoPrompt
					? sanitizePromptForModeration(resolvedVideoPrompt)
					: resolvedVideoPrompt;

			try {
				const videoAsset = await generateVideo({
					imageUrl: scene.imageUrl,
					duration: scene.duration ?? 7,
					fakeData: fastify.config.FAKE_DATA,
					videoPrompt: safeVideoPrompt,
					provider,
					openaiApiKey: fastify.config.OPENAI_API_KEY,
					xaiApiKey: fastify.config.XAI_API_KEY,
					lowQuality,
					cancellationRequested: () =>
						isCancellationRequested(fastify, videoId),
				});
				if (await isCancellationRequested(fastify, videoId)) return;
				const videoUrl = videoAsset.buffer
					? await uploadGeneratedVideo(
							fastify,
							`${videoData.user_id}/${videoId}/videos/${scene.id}.mp4`,
							videoAsset.buffer,
							videoAsset.contentType ?? "video/mp4",
						)
					: videoAsset.url;
				if (!videoUrl) throw new Error("Aucune vidéo générée");
				await enqueue(async () => {
					scenes[i] = {
						...scene,
						videoUrl,
						videoSource: "generated",
						videoStale: false,
						status: "done",
						errorMessage: null,
					};
					await logMediaAiCall(fastify, {
						projectId: videoId,
						sceneId: scene.id,
						step: "generate_video",
						provider,
						model,
						prompt: safeVideoPrompt,
						status: "success",
						startedAt,
						requestPayload: {
							model,
							prompt: safeVideoPrompt,
							provider,
							duration: scene.duration ?? 7,
							imageUrl: scene.imageUrl,
							lowQuality,
						},
						responsePayload: {
							assetUrl: videoUrl,
							contentType: videoAsset.contentType ?? null,
							source: videoAsset.buffer ? "buffer" : "url",
						},
					});
					await updateSceneInDb(fastify, videoId, scenes);
				});
				fastify.log.info(`🎥 Scene ${scene.id} video ready`);
			} catch (err) {
				if (await isCancellationRequested(fastify, videoId)) return;
				const message = isModerationError(err)
					? getModerationErrorMessage(videoData.language ?? "en")
					: err instanceof Error
						? err.message
						: "Project generation failed";
				await logMediaAiCall(fastify, {
					projectId: videoId,
					sceneId: scene.id,
					step: "generate_video",
					provider,
					model,
					prompt: safeVideoPrompt,
					status: "error",
					startedAt,
					errorMessage: message,
					requestPayload: {
						model,
						prompt: safeVideoPrompt,
						provider,
						duration: scene.duration ?? 7,
						imageUrl: scene.imageUrl,
						lowQuality,
					},
				});
				fastify.log.error(err, `Scene ${scene.id} video generation failed`);
				await enqueue(async () => {
					scenes[i] = { ...scene, status: "error", errorMessage: message };
					await updateSceneInDb(fastify, videoId, scenes);
				});
			}
		}),
	);

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "videos", scenes);
		return;
	}

	const doneScenes = scenes.filter((s) => s.status === "done" && s.videoUrl);

	if (doneScenes.length === 0) {
		await fastify.supabase
			.from("projects")
			.update({
				status: "error",
				error_message: null,
			})
			.eq("id", videoId);
		return;
	}

	await syncVideoPhaseStatus(fastify, videoId, scenes);
	fastify.log.info(
		`✅ Project phase finished — ${doneScenes.length}/${scenes.length} scenes OK`,
	);
}

async function runAssemblePhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
) {
	const { data: videoData } = await fastify.supabase
		.from("projects")
		.select(
			"scenes, language, output_languages, tone, audio_mode, low_quality, voice_gender, ambience_track_id, subtitle_enabled, visual_style, keep_source_audio_when_available, has_draft_changes, dirty_from_step",
		)
		.eq("id", videoId)
		.single();

	if (!videoData) throw new Error("Vidéo introuvable");

	const scenes = normalizeScenes(videoData.scenes);
	const doneScenes = scenes
		.filter(
			(scene) =>
				scene.videoUrl && !scene.audioStale && scene.status !== "error",
		)
		.sort((a, b) => a.order - b.order);

	if (doneScenes.length === 0) {
		throw new Error("Aucune scène disponible pour l'assemblage");
	}

	await setProjectStatus(fastify, videoId, "assembling", {
		error_message: null,
	});

	const sourceLanguage = (videoData.language ?? "fr") as ProjectLanguage;
	const outputLanguages = normalizeOutputLanguages(
		videoData.output_languages,
		sourceLanguage,
	);
	const audioMode = videoData.audio_mode ?? "narration";
	const hasNarration = audioMode !== "none";
	const sourceAssembleScenes: AssembleScene[] = doneScenes.map((scene) => ({
		videoUrl: scene.videoUrl as string,
		audioUrl: hasNarration ? (scene.audioUrl ?? null) : null,
		order: scene.order,
		narration: scene.narration,
		duration: scene.duration,
		audioDurationSeconds: scene.audioDurationSeconds ?? null,
	}));
	const ambienceTrack = getAmbienceTrackById(videoData.ambience_track_id);
	let canonicalFinalVideoUrl: string | null = null;
	for (const outputLanguage of outputLanguages) {
		let localizedScenes = sourceAssembleScenes;
		if (outputLanguage !== sourceLanguage) {
			const translatedScenes = await translateNarrationScenes(fastify, {
				projectId: videoId,
				sourceLanguage,
				targetLanguage: outputLanguage,
				tone: (videoData.tone ?? "serious") as VideoTone,
				scenes: doneScenes.map((scene) => ({
					id: scene.id,
					order: scene.order,
					duration: scene.duration,
					narration: scene.narration,
				})),
			});
			const translatedById = new Map(
				translatedScenes.map((scene) => [scene.id, scene.narration]),
			);
			const localizedAudioById = new Map<string, string | null>();
			if (hasNarration) {
				await Promise.all(
					doneScenes.map(async (scene) => {
						const narration = translatedById.get(scene.id) ?? scene.narration;
						const audio = await generateAndStoreNarrationAudio(
							fastify,
							userId,
							`${userId}/${videoId}/audio/${outputLanguage}/${scene.id}.mp3`,
							narration,
							scene.duration,
							{
								language: outputLanguage,
								tone: (videoData.tone ?? "serious") as VideoTone,
								voiceGender: videoData.voice_gender ?? "male",
								lowQuality: resolveProjectLowQuality(videoData.low_quality),
								projectId: videoId,
								sceneId: scene.id,
							},
						);
						localizedAudioById.set(scene.id, audio.audioUrl);
					}),
				);
			}
			localizedScenes = doneScenes.map((scene) => ({
				videoUrl: scene.videoUrl as string,
				audioUrl: hasNarration
					? (localizedAudioById.get(scene.id) ?? null)
					: null,
				order: scene.order,
				narration: translatedById.get(scene.id) ?? scene.narration,
				duration: scene.duration,
				audioDurationSeconds: null,
			}));
		}

		const finalVideoUrl = await assembleAndStore(
			fastify,
			videoId,
			userId,
			localizedScenes,
			{
				ambienceUrl: ambienceTrack?.url ?? null,
				preserveSourceAudio:
					Boolean(videoData.keep_source_audio_when_available) && !hasNarration,
				subtitleEnabled: Boolean(videoData.subtitle_enabled),
				visualStyle: videoData.visual_style ?? "none",
				outputKey: `final-${outputLanguage}`,
			},
		);
		await createFinalVideoVersion(
			fastify,
			videoId,
			finalVideoUrl,
			outputLanguage,
		);
		if (!canonicalFinalVideoUrl || outputLanguage === sourceLanguage) {
			canonicalFinalVideoUrl = finalVideoUrl;
		}
	}
	await cleanupPreviewAudio(
		fastify,
		userId,
		doneScenes.map((scene) => scene.id),
	);

	await fastify.supabase
		.from("projects")
		.update({
			status: "done",
			final_video_url: canonicalFinalVideoUrl,
			has_draft_changes: false,
			dirty_from_step: null,
			error_message: null,
		})
		.eq("id", videoId);
}

// ─── Worker setup ─────────────────────────────────────────────────────────────

export async function setupProjectWorker(fastify: FastifyInstance) {
	fal.config({ credentials: fastify.config.FAL_KEY });

	const queue = getProjectQueue();

	queue.process(async (job) => {
		const { projectId, phase } = job.data;
		const bullJobId = job.id.toString();

		fastify.log.info(
			`🎬 Project job ${job.id} started — projectId=${projectId} phase=${phase}`,
		);
		await markProjectJobProcessing(fastify, bullJobId);

		const { data: existing } = await fastify.supabase
			.from("projects")
			.select("status, error_message, scenes, has_draft_changes")
			.eq("id", projectId)
			.single();

		if (isVideoGenerationCancelRequested(existing?.error_message)) {
			const cancelPhase = inferGenerationPhase(
				existing?.status,
				normalizeScenes(existing?.scenes),
			);
			if (!cancelPhase) {
				await finalizeProjectJob(fastify, {
					bullJobId,
					status: "cancelled",
					errorMessage: "Job ignored because generation was already cancelled",
				});
				fastify.log.warn(
					`Project ${projectId} cancel-requested without active generation phase, skipping job`,
				);
				return { skipped: true };
			}
			await finalizeCancellation(
				fastify,
				projectId,
				cancelPhase,
				normalizeScenes(existing?.scenes),
			);
			await finalizeProjectJob(fastify, {
				bullJobId,
				status: "cancelled",
				errorMessage: "Job ignored because generation was already cancelled",
			});
			fastify.log.warn(
				`Project ${projectId} already cancel-requested, skipping job`,
			);
			return { skipped: true };
		}

		const terminalStatuses = ["done", "error"];
		const imagesDoneStatuses = [
			"images_ready",
			"generating_videos",
			"videos_ready",
			"assembling",
			"done",
			"error",
		];
		const assembleDoneStatuses = ["done"];
		const audioDoneStatuses = [
			"generating_images",
			"images_ready",
			"generating_videos",
			"videos_ready",
			"assembling",
			"done",
			"error",
		];

		if (
			phase === "audio" &&
			!job.data.sceneIds?.length &&
			audioDoneStatuses.includes(existing?.status)
		) {
			await finalizeProjectJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Project ${projectId} audio already done or beyond (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (
			phase === "images" &&
			!job.data.sceneIds?.length &&
			imagesDoneStatuses.includes(existing?.status)
		) {
			await finalizeProjectJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Project ${projectId} images already done (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (
			phase === "videos" &&
			!job.data.sceneIds?.length &&
			terminalStatuses.includes(existing?.status)
		) {
			await finalizeProjectJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Project ${projectId} already terminal (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (
			phase === "assemble" &&
			assembleDoneStatuses.includes(existing?.status) &&
			!existing?.has_draft_changes
		) {
			await finalizeProjectJob(fastify, {
				bullJobId,
				status: "done",
				errorMessage: null,
			});
			fastify.log.warn(
				`Project ${projectId} assembly already done (status=${existing?.status}), skipping replay`,
			);
			return { skipped: true };
		}

		if (phase === "audio") {
			await heartbeatProjectJob(fastify, bullJobId);
			await runAudioPhase(
				fastify,
				projectId,
				job.data.userId,
				job.data.sceneIds,
			);
		} else if (phase === "images") {
			await heartbeatProjectJob(fastify, bullJobId);
			if (!job.data.sceneIds?.length) {
				await runAudioPhase(fastify, projectId, job.data.userId);
				await heartbeatProjectJob(fastify, bullJobId);
			}
			await runImagePhase(
				fastify,
				projectId,
				job.data.sceneIds,
				job.data.imageProvider,
			);
		} else if (phase === "videos") {
			await heartbeatProjectJob(fastify, bullJobId);
			await runVideoPhase(fastify, projectId, job.data.sceneIds);
		} else {
			await heartbeatProjectJob(fastify, bullJobId);
			await runAssemblePhase(fastify, projectId, job.data.userId);
		}

		await finalizeProjectJob(fastify, {
			bullJobId,
			status: "done",
			errorMessage: null,
		});

		return { phase };
	});

	queue.on("failed", (job, err) => {
		fastify.log.error({ err }, `❌ Project job ${job.id} failed`);
		const { projectId } = job.data;
		const bullJobId = job.id.toString();
		if (
			err instanceof Error &&
			err.message === VIDEO_GENERATION_CANCEL_REQUESTED
		) {
			void finalizeProjectJob(fastify, {
				bullJobId,
				status: "cancelled",
				errorMessage: err.message,
			});
			return;
		}
		void finalizeProjectJob(fastify, {
			bullJobId,
			status: "error",
			errorMessage: err.message,
		});
		fastify.supabase
			.from("projects")
			.update({ status: "error", error_message: err.message })
			.eq("id", projectId)
			.then(() => {});
	});

	fastify.log.info("Project worker started");
}
