import { randomUUID } from "node:crypto";
import { fal } from "@fal-ai/client";
import {
	getAmbienceTrackById,
	normalizeVideoVisualStyle,
	type ProjectLanguage,
	type ProjectOutputLanguage,
	VIDEO_GENERATION_CANCEL_REQUESTED,
	type VideoAudioMode,
	type VideoScene,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { generateProjectBible } from "../../ai/project/bible/projectBible";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";
import { decomposePrompt, type TextGenerationProvider } from "../../ai/project/decomposePrompt";
import { normalizeProjectBriefAnalysis } from "../project/project.mapper";
import { ProjectService } from "../project/project.service";
import {
	generateImage,
	type ImageGenerationProvider,
	MODEL_TEXT_TO_IMAGE,
	OPENAI_IMAGE_MODEL,
	XAI_IMAGE_MODEL,
} from "../../ai/project/generateImage";
import {
	FAL_KLING_MODEL_HQ,
	generateVideo,
	getModerationErrorMessage,
	isModerationError,
	OPENAI_VIDEO_MODEL_HQ,
	type VideoGenerationProvider,
} from "../../ai/project/generateVideo";
import {
	XAI_DEFAULT_VIDEO_RESOLUTION,
	XAI_VIDEO_MODEL,
} from "../../ai/project/xai";
import {
	type AssembleScene,
	assembleAndStore,
} from "../project/assemble.service";
import { generateAndStoreNarrationAudio } from "../project/audio.service";
import { ProfileAudioService } from "../profile-audio.service";
import {
	buildCancelledGenerationState,
	type GenerationPhase,
	inferGenerationPhase,
	isVideoGenerationCancelRequested,
} from "../project/generationCancellation";
import { translateNarrationScenes } from "../project/narrationTranslation.service";
import { createProjectAiCall } from "../project/projectAiCallStore";
import { normalizeScenes } from "../project/sceneNormalization";
import {
	finalizeProjectJob,
	heartbeatProjectJob,
	markProjectJobProcessing,
} from "./projectJobStore";
import { getProjectQueue } from "./projectQueue";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const projectWriteChains = new Map<string, Promise<unknown>>();

async function withProjectWriteLock<T>(
	projectId: string,
	fn: () => Promise<T>,
): Promise<T> {
	const previous = projectWriteChains.get(projectId) ?? Promise.resolve();
	const next = previous.then(fn, fn);
	const guard = next.catch(() => undefined);
	projectWriteChains.set(projectId, guard);

	try {
		return await next;
	} finally {
		if (projectWriteChains.get(projectId) === guard) {
			projectWriteChains.delete(projectId);
		}
	}
}

function makeWriteQueue() {
	let chain: Promise<void> = Promise.resolve();
	return async function enqueue(fn: () => Promise<void>): Promise<void> {
		const next = chain.then(fn);
		chain = next.catch(() => {});
		await next;
	};
}

function isStreetInterviewGenerationContext(params: {
	briefAnalysis?: unknown;
	visualStyle?: VideoVisualStyle | null;
}): boolean {
	const raw =
		params.briefAnalysis &&
		typeof params.briefAnalysis === "object" &&
		!Array.isArray(params.briefAnalysis)
			? (params.briefAnalysis as Record<string, unknown>)
			: null;
	if (
		raw?.format === "street_interview" ||
		raw?.cameraMode === "fixed_interview"
	) {
		return true;
	}
	return normalizeVideoVisualStyle(params.visualStyle) === "street_interview";
}

async function readProjectSceneState(
	fastify: FastifyInstance,
	videoId: string,
): Promise<{
	audioMode: "narration" | "none";
	dirtyFromStep: number | null;
	errorMessage: string | null;
	hasDraftChanges: boolean;
	scenes: VideoScene[];
	status: string | null;
}> {
	const { data, error } = await fastify.supabase
		.from("projects")
		.select(
			"audio_mode, dirty_from_step, error_message, has_draft_changes, scenes, status",
		)
		.eq("id", videoId)
		.single();

	if (error) throw error;

	return {
		audioMode: (data?.audio_mode ?? "narration") as "narration" | "none",
		dirtyFromStep:
			typeof data?.dirty_from_step === "number" ? data.dirty_from_step : null,
		errorMessage:
			typeof data?.error_message === "string" ? data.error_message : null,
		hasDraftChanges: Boolean(data?.has_draft_changes),
		scenes: normalizeScenes(data?.scenes),
		status: typeof data?.status === "string" ? data.status : null,
	};
}

function getAggregatedProjectState(input: {
	audioMode: "narration" | "none";
	dirtyFromStep: number | null;
	errorMessage: string | null;
	hasDraftChanges: boolean;
	scenes: VideoScene[];
	status: string | null;
}) {
	const { audioMode, dirtyFromStep, errorMessage, hasDraftChanges, scenes, status } =
		input;
	const anyGeneratingAudio = scenes.some(
		(scene) => scene.status === "generating_audio",
	);
	const anyGeneratingImage = scenes.some(
		(scene) => scene.status === "generating_image",
	);
	const anyGeneratingVideo = scenes.some(
		(scene) => scene.status === "generating_video",
	);
	const hasReadyImages = scenes.some(
		(scene) => !!scene.imageUrl && !scene.imageStale,
	);
	const allImagesReady =
		scenes.length > 0 &&
		scenes.every(
			(scene) =>
				(!!scene.imageUrl && !scene.imageStale) || scene.status === "error",
		);
	const allScenesErrored =
		scenes.length > 0 && scenes.every((scene) => scene.status === "error");
	const imageEligibleScenes = scenes.filter(
		(scene) =>
			(!!scene.imageUrl && !scene.imageStale) || scene.status === "error",
	);
	const videoReadyScenes = imageEligibleScenes.filter(
		(scene) => scene.status === "done" && !!scene.videoUrl && !scene.videoStale,
	);
	const hasReadyVideos = videoReadyScenes.length > 0;
	const allVideosReady =
		imageEligibleScenes.length > 0 &&
		imageEligibleScenes.every(
			(scene) =>
				scene.status === "error" ||
				(scene.status === "done" && !!scene.videoUrl && !scene.videoStale),
		);
	const allAudioReady =
		scenes.length > 0 &&
		scenes.every(
			(scene) =>
				(scene.audioUrl && !scene.audioStale) || scene.status === "error",
		);

	let nextStatus = status ?? "pending";
	if (status === "assembling" || status === "done") {
		nextStatus = status;
	} else if (anyGeneratingVideo) {
		nextStatus = "generating_videos";
	} else if (allVideosReady) {
		nextStatus = "videos_ready";
	} else if (anyGeneratingImage) {
		nextStatus = "generating_images";
	} else if (allImagesReady) {
		nextStatus = "images_ready";
	} else if (anyGeneratingAudio) {
		nextStatus = "generating_audio";
	} else if (audioMode !== "none" && allAudioReady) {
		nextStatus = "audio_ready";
	} else if ((hasReadyImages || hasReadyVideos) && audioMode === "none") {
		nextStatus = hasReadyVideos ? "videos_ready" : "images_ready";
	} else if (
		!hasReadyVideos &&
		imageEligibleScenes.length > 0 &&
		imageEligibleScenes.every((scene) => scene.status === "error")
	) {
		nextStatus = "error";
	} else if (allScenesErrored) {
		nextStatus = "error";
	} else {
		nextStatus = "pending";
	}

	let nextDirtyFromStep = dirtyFromStep;
	if (hasDraftChanges && nextDirtyFromStep !== null) {
		if (nextDirtyFromStep <= 1 && allAudioReady && allVideosReady) {
			nextDirtyFromStep = 4;
		} else if (nextDirtyFromStep <= 3 && hasReadyVideos) {
			nextDirtyFromStep = 4;
		} else if (nextDirtyFromStep <= 2 && hasReadyImages) {
			nextDirtyFromStep = 3;
		}
	}

	return {
		status: nextStatus,
		errorMessage: isVideoGenerationCancelRequested(errorMessage)
			? errorMessage
			: nextStatus === "error"
				? errorMessage
				: null,
		dirtyFromStep: nextDirtyFromStep,
	};
}

async function mutateProjectScenes(
	fastify: FastifyInstance,
	videoId: string,
	mutate: (scenes: VideoScene[]) => VideoScene[],
) {
	return withProjectWriteLock(videoId, async () => {
		const current = await readProjectSceneState(fastify, videoId);
		const scenes = mutate(current.scenes);
		const aggregate = getAggregatedProjectState({
			...current,
			scenes,
		});

		await fastify.supabase
			.from("projects")
			.update({
				scenes,
				status: aggregate.status,
				error_message: aggregate.errorMessage,
				dirty_from_step: aggregate.dirtyFromStep,
			})
			.eq("id", videoId);

		return {
			...current,
			scenes,
			status: aggregate.status,
			errorMessage: aggregate.errorMessage,
			dirtyFromStep: aggregate.dirtyFromStep,
		};
	});
}

function updateLocalScenes(
	scenes: VideoScene[],
	sceneIds: string[],
	mutate: (scene: VideoScene) => VideoScene,
) {
	for (let index = 0; index < scenes.length; index++) {
		const scene = scenes[index];
		if (!scene || !sceneIds.includes(scene.id)) continue;
		scenes[index] = mutate(scene);
	}
}

async function patchScenes(
	fastify: FastifyInstance,
	videoId: string,
	scenes: VideoScene[],
	sceneIds: string[],
	mutate: (scene: VideoScene) => VideoScene,
) {
	updateLocalScenes(scenes, sceneIds, mutate);
	await mutateProjectScenes(fastify, videoId, (currentScenes) =>
		currentScenes.map((scene) =>
			sceneIds.includes(scene.id) ? mutate(scene) : scene,
		),
	);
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

function resolveVideoModel(provider: VideoGenerationProvider) {
	if (provider === "openai") {
		return OPENAI_VIDEO_MODEL_HQ;
	}
	if (provider === "grok") {
		return XAI_VIDEO_MODEL;
	}
	return FAL_KLING_MODEL_HQ;
}

function resolveLoggedVideoResolution(
	provider: VideoGenerationProvider,
): string | null {
	if (provider === "grok") return XAI_DEFAULT_VIDEO_RESOLUTION;
	if (provider === "openai") return "720x1280";
	return null;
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
	await withProjectWriteLock(videoId, async () => {
		await fastify.supabase
			.from("projects")
			.update({ status, ...extra })
			.eq("id", videoId);
	});
}

async function syncImagePhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	_scenes: VideoScene[],
) {
	await withProjectWriteLock(videoId, async () => {
		const current = await readProjectSceneState(fastify, videoId);
		const aggregate = getAggregatedProjectState(current);
		await fastify.supabase
			.from("projects")
			.update({
				status: aggregate.status,
				error_message: aggregate.errorMessage,
				dirty_from_step: aggregate.dirtyFromStep,
			})
			.eq("id", videoId);
	});
}

async function syncAudioPhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	_scenes: VideoScene[],
) {
	await withProjectWriteLock(videoId, async () => {
		const current = await readProjectSceneState(fastify, videoId);
		const aggregate = getAggregatedProjectState(current);
		await fastify.supabase
			.from("projects")
			.update({
				status: aggregate.status,
				error_message: aggregate.errorMessage,
				dirty_from_step: aggregate.dirtyFromStep,
			})
			.eq("id", videoId);
	});
}

async function syncVideoPhaseStatus(
	fastify: FastifyInstance,
	videoId: string,
	_scenes: VideoScene[],
) {
	await withProjectWriteLock(videoId, async () => {
		const current = await readProjectSceneState(fastify, videoId);
		const aggregate = getAggregatedProjectState(current);
		await fastify.supabase
			.from("projects")
			.update({
				status: aggregate.status,
				error_message: aggregate.errorMessage,
				dirty_from_step: aggregate.dirtyFromStep,
			})
			.eq("id", videoId);
	});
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
	await withProjectWriteLock(videoId, async () => {
		await fastify.supabase
			.from("projects")
			.update({
				error_message: cancelled.errorMessage,
				scenes: cancelled.scenes,
				status: cancelled.status,
			})
			.eq("id", videoId);
	});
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
			"scenes, prompt, template, tone, language, status, audio_mode, voice_gender",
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
	await setProjectStatus(fastify, videoId, "generating_audio");

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "audio", scenes);
		return;
	}

	const enqueue = makeWriteQueue();

	await Promise.allSettled(
		scenes.map(async (scene) => {
			if (targetedSceneIds && !targetedSceneIds.has(scene.id)) return;
			if (scene.audioUrl && !scene.audioStale) return;

			await enqueue(async () => {
				await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
					...current,
					status: "generating_audio",
					errorMessage: null,
				}));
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
						projectId: videoId,
						sceneId: scene.id,
					},
				);
				await enqueue(async () => {
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						narration: audio.narration,
						audioUrl: audio.audioUrl,
						audioDurationSeconds: audio.audioDurationSeconds,
						narrationFitStatus: audio.narrationFitStatus,
						narrationFitAttempts: audio.narrationFitAttempts,
						audioStale: false,
						status:
							current.videoUrl && !current.videoStale ? "done" : "pending",
						errorMessage: null,
					}));
				});
				fastify.log.info(`🎙  Scene ${scene.id} audio ready`);
			} catch (err) {
				fastify.log.error(err, `Scene ${scene.id} audio generation failed`);
				await enqueue(async () => {
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						status: "error",
						errorMessage:
							err instanceof Error ? err.message : "Audio generation failed",
					}));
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
			"scenes, user_id, prompt, visual_style, brief_analysis",
		)
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIds = sceneIds?.length ? new Set(sceneIds) : null;
	await setProjectStatus(fastify, videoId, "generating_images");

	const character = "none";
	const visualStyle =
		(videoData.visual_style as VideoVisualStyle | null | undefined) ?? "none";
	const isStreetInterview = isStreetInterviewGenerationContext({
		briefAnalysis: videoData.brief_analysis,
		visualStyle,
	});
	if (character !== "none") {
		fastify.log.info(`👤 Using character LoRA: ${character}`);
	}

	const enqueue = makeWriteQueue();

	if (await isCancellationRequested(fastify, videoId)) {
		await finalizeCancellation(fastify, videoId, "images", scenes);
		return;
	}

	if (!targetedSceneIds && isStreetInterview) {
		const reusableScene = scenes.find(
			(scene) =>
				scene.imageUrl && !scene.imageStale && scene.status !== "error",
		);
		if (reusableScene?.imageUrl) {
			await enqueue(async () => {
				const reusableSceneIds = scenes
					.filter(
						(scene) =>
							scene.status !== "error" &&
							(!scene.imageUrl || scene.imageStale),
					)
					.map((scene) => scene.id);
				await patchScenes(
					fastify,
					videoId,
					scenes,
					reusableSceneIds,
					(current) => ({
						...current,
						imageUrl: reusableScene.imageUrl,
						imageSource: reusableScene.imageSource ?? "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					}),
				);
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
		const resolvedImagePrompt =
			anchorScene.imagePrompt?.trim() ||
			anchorScene.narration?.trim() ||
			videoData.prompt?.trim() ||
			"vertical 9:16 hyperreal captured frame";

		await enqueue(async () => {
			await patchScenes(fastify, videoId, scenes, [anchorScene.id], (current) => ({
				...current,
				status: "generating_image",
				errorMessage: null,
			}));
		});

		try {
			const imageAsset = await generateImage({
				imagePrompt: resolvedImagePrompt,
				fakeData: fastify.config.FAKE_DATA,
				character,
				provider,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				xaiApiKey: fastify.config.XAI_API_KEY,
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
				const reusableSceneIds = scenes
					.filter((scene) => scene.status !== "error")
					.map((scene) => scene.id);
				await patchScenes(
					fastify,
					videoId,
					scenes,
					reusableSceneIds,
					(current) => ({
						...current,
						imagePrompt:
							current.id === anchorScene.id
								? resolvedImagePrompt
								: current.imagePrompt,
						imageUrl,
						imageSource: "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					}),
				);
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
									? "2k 9:16"
									: "1024x1536",
						reuseAcrossScenes: true,
					},
					responsePayload: {
						assetUrl: imageUrl,
						contentType: imageAsset.contentType ?? null,
						source: imageAsset.buffer ? "buffer" : "url",
					},
				});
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
								? "2k 9:16"
								: "1024x1536",
					reuseAcrossScenes: true,
				},
			});
			await enqueue(async () => {
				await patchScenes(fastify, videoId, scenes, [anchorScene.id], (current) => ({
					...current,
					status: "error",
					errorMessage: message,
				}));
			});
		}

		await syncImagePhaseStatus(fastify, videoId, scenes);
		return;
	}

	await Promise.allSettled(
		scenes.map(async (scene) => {
			if (targetedSceneIds && !targetedSceneIds.has(scene.id)) return;
			if (scene.status === "error") return;
			if (!targetedSceneIds && scene.imageUrl && !scene.imageStale) return;

			const provider = imageProvider ?? fastify.config.IMAGE_PROVIDER;
			const startedAt = new Date();
			const model = resolveImageModel(provider);
			const resolvedImagePrompt =
				scene.imagePrompt?.trim() ||
				scene.narration?.trim() ||
				videoData.prompt?.trim() ||
				"vertical 9:16 hyperreal captured frame";

			await enqueue(async () => {
				await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
					...current,
					status: "generating_image",
					errorMessage: null,
				}));
			});

			try {
				const imageAsset = await generateImage({
					imagePrompt: resolvedImagePrompt,
					fakeData: fastify.config.FAKE_DATA,
					character,
					provider,
					openaiApiKey: fastify.config.OPENAI_API_KEY,
					xaiApiKey: fastify.config.XAI_API_KEY,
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
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						imagePrompt: resolvedImagePrompt,
						imageUrl,
						imageSource: "generated",
						imageStale: false,
						status: "pending",
						errorMessage: null,
					}));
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
										? "2k 9:16"
										: "1024x1536",
						},
						responsePayload: {
							assetUrl: imageUrl,
							contentType: imageAsset.contentType ?? null,
							source: imageAsset.buffer ? "buffer" : "url",
						},
					});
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
									? "2k 9:16"
									: "1024x1536",
					},
				});
				fastify.log.error(err, `Scene ${scene.id} image generation failed`);
				await enqueue(async () => {
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						status: "error",
						errorMessage: message,
					}));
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
		.select("scenes, user_id, language")
		.eq("id", videoId)
		.single();

	if (!videoData?.scenes) throw new Error("Scènes introuvables");

	const scenes = normalizeScenes(videoData.scenes);
	const targetedSceneIdSet = sceneIds?.length ? new Set(sceneIds) : null;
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
			await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
				...current,
				status: "generating_video",
				errorMessage: null,
			}));

			const provider = fastify.config.VIDEO_PROVIDER;
			const startedAt = new Date();
			const model = resolveVideoModel(provider);
			const loggedResolution = resolveLoggedVideoResolution(provider);
			const resolvedVideoPrompt =
				scene.videoPrompt ||
				scene.narration ||
				"Natural vertical video, preserve subject identity and motion clarity";
			const videoAsset = await generateVideo({
				imageUrl: scene.imageUrl ?? "",
				duration: scene.duration ?? 7,
				fakeData: fastify.config.FAKE_DATA,
				videoPrompt: resolvedVideoPrompt,
				provider,
				openaiApiKey: fastify.config.OPENAI_API_KEY,
				xaiApiKey: fastify.config.XAI_API_KEY,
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
			await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
				...current,
				videoUrl,
				videoSource: "generated",
				videoStale: false,
				status: "done",
				errorMessage: null,
			}));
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
					resolution: loggedResolution,
				},
				responsePayload: {
					assetUrl: videoUrl,
					contentType: videoAsset.contentType ?? null,
					source: videoAsset.buffer ? "buffer" : "url",
				},
			});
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
		scenes.map(async (scene) => {
			if (targetedSceneIdSet && !targetedSceneIdSet.has(scene.id)) return;
			if (!scene.imageUrl) return;
			if (scene.status === "done" && scene.videoUrl && !scene.videoStale)
				return;

			const provider = fastify.config.VIDEO_PROVIDER;
			const startedAt = new Date();
			const model = resolveVideoModel(provider);
			const loggedResolution = resolveLoggedVideoResolution(provider);

			await enqueue(async () => {
				await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
					...current,
					status: "generating_video",
					errorMessage: null,
				}));
			});

			const resolvedVideoPrompt =
				scene.videoPrompt ||
				scene.narration ||
				"Natural vertical video, preserve subject identity and motion clarity";

			try {
				const videoAsset = await generateVideo({
					imageUrl: scene.imageUrl,
					duration: scene.duration ?? 7,
					fakeData: fastify.config.FAKE_DATA,
					videoPrompt: resolvedVideoPrompt,
					provider,
					openaiApiKey: fastify.config.OPENAI_API_KEY,
					xaiApiKey: fastify.config.XAI_API_KEY,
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
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						videoUrl,
						videoSource: "generated",
						videoStale: false,
						status: "done",
						errorMessage: null,
					}));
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
							resolution: loggedResolution,
						},
						responsePayload: {
							assetUrl: videoUrl,
							contentType: videoAsset.contentType ?? null,
							source: videoAsset.buffer ? "buffer" : "url",
						},
					});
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
					prompt: resolvedVideoPrompt,
					status: "error",
					startedAt,
					errorMessage: message,
					requestPayload: {
						model,
						prompt: resolvedVideoPrompt,
						provider,
						duration: scene.duration ?? 7,
						imageUrl: scene.imageUrl,
						resolution: loggedResolution,
					},
				});
				fastify.log.error(err, `Scene ${scene.id} video generation failed`);
				await enqueue(async () => {
					await patchScenes(fastify, videoId, scenes, [scene.id], (current) => ({
						...current,
						status: "error",
						errorMessage: message,
					}));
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
			"scenes, language, output_languages, tone, audio_mode, voice_gender, ambience_track_id, custom_ambience_track_id, subtitle_enabled, visual_style, keep_source_audio_when_available, has_draft_changes, dirty_from_step",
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
	const profileAudioService = new ProfileAudioService(fastify);
	const customAmbienceTrackId =
		typeof videoData.custom_ambience_track_id === "string"
			? videoData.custom_ambience_track_id
			: null;
	const customAmbienceUrl = customAmbienceTrackId
		? (
				await profileAudioService.getOwnedTrack(customAmbienceTrackId, userId)
			).previewUrl
		: null;
	const ambienceUrl = customAmbienceUrl ?? ambienceTrack?.url ?? null;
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
				ambienceUrl,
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

// ─── Phase: storyboard ────────────────────────────────────────────────────────

async function runStoryboardPhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
) {
	const service = new ProjectService(fastify);
	try {
		await service.generateStoryboardForProject(videoId, userId);
	} catch (err) {
		await withProjectWriteLock(videoId, async () => {
			await fastify.supabase
				.from("projects")
				.update({
					status: "error",
					error_message: err instanceof Error ? err.message : "Storyboard generation failed",
				})
				.eq("id", videoId);
		});
		throw err;
	}
}

// ─── Phase: decompose ─────────────────────────────────────────────────────────

async function runDecomposePhase(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	params: import("./projectQueue").DecomposeJobParams,
) {
	const { data: projectData } = await fastify.supabase
		.from("projects")
		.select("brief_analysis, casting, continuity")
		.eq("id", videoId)
		.single();

	const briefAnalysis = normalizeProjectBriefAnalysis(projectData?.brief_analysis);
	let casting = Array.isArray(projectData?.casting)
		? projectData.casting
				.map((p: unknown) => normalizeCharacterProfile(p))
				.filter((p): p is NonNullable<typeof p> => p !== null && p !== undefined)
		: [];
	let continuity = normalizeContinuityBible(projectData?.continuity);
	let sceneBriefs = params.sceneBriefs;

	const provider = (fastify.config.TEXT_PROVIDER ||
		fastify.config.DECOMPOSE_PROVIDER ||
		"openai") as TextGenerationProvider;

	const needsBible =
		sceneBriefs?.length &&
		briefAnalysis?.productionHints.likelyNeedsContinuityBible !== false;

	if (needsBible) {
		const bible = await generateProjectBible({
			prompt: params.prompt,
			storyboardScenes: sceneBriefs!,
			language: params.language as ProjectLanguage,
			template: params.template as VideoTemplate,
			tone: params.tone as VideoTone,
			visualStyle: params.visualStyle as VideoVisualStyle,
			character: "none",
			briefAnalysis,
			provider,
			openaiApiKey: fastify.config.OPENAI_API_KEY,
			falApiKey: fastify.config.FAL_KEY,
			anthropicApiKey: fastify.config.ANTHROPIC_API_KEY,
			fakeData: fastify.config.FAKE_DATA,
			traceGroupId: randomUUID(),
		});
		sceneBriefs = bible.storyboardScenes;
		casting = bible.casting;
		continuity = bible.continuity;

		await fastify.supabase
			.from("projects")
			.update({ storyboard_scenes: sceneBriefs, casting, continuity })
			.eq("id", videoId);
	}

	const result = await decomposePrompt({
		prompt: params.prompt,
		template: params.template as VideoTemplate,
		sceneCount: params.sceneCount as import("@framly/shared").SceneCountOption | undefined,
		targetDurationSeconds: params.targetDurationSeconds as import("@framly/shared").TargetDurationOption | undefined,
		sceneBriefs,
		language: params.language as ProjectLanguage,
		character: "none",
		tone: params.tone as VideoTone,
		visualStyle: params.visualStyle as VideoVisualStyle,
		audioMode: params.audioMode as VideoAudioMode,
		keepSourceAudioWhenAvailable: params.keepSourceAudioWhenAvailable,
		subtitleEnabled: params.subtitleEnabled,
		ambienceTrackId: params.ambienceTrackId ?? null,
		briefAnalysis,
		casting,
		continuity,
		provider,
		openaiApiKey: fastify.config.OPENAI_API_KEY,
		falApiKey: fastify.config.FAL_KEY,
		anthropicApiKey: fastify.config.ANTHROPIC_API_KEY,
		fakeData: fastify.config.FAKE_DATA,
		traceGroupId: randomUUID(),
		onTextGenerationLog: async (entry) => {
			try {
				await fastify.supabase.from("project_ai_calls").insert({
					project_id: videoId,
					user_id: userId,
					step: entry.step,
					provider: entry.provider,
					model: entry.model,
					status: entry.status,
					latency_ms: entry.latencyMs,
					started_at: entry.startedAt,
					finished_at: entry.finishedAt,
					trace_group_id: entry.traceGroupId,
					system_prompt: entry.systemPrompt ?? null,
					user_prompt: entry.userPrompt ?? null,
					final_prompt: entry.finalPrompt ?? null,
					response_text: entry.responseText ?? null,
					input_tokens: entry.inputTokens ?? null,
					output_tokens: entry.outputTokens ?? null,
					error_message: entry.errorMessage ?? null,
				});
			} catch {
				// non-fatal
			}
		},
	});

	if (result.userError || !result.scenes.length) {
		await withProjectWriteLock(videoId, async () => {
			await fastify.supabase
				.from("projects")
				.update({
					status: "error",
					error_message: result.userError ?? "Decompose failed",
				})
				.eq("id", videoId);
		});
		return;
	}

	await withProjectWriteLock(videoId, async () => {
		await fastify.supabase
			.from("projects")
			.update({
				scenes: result.scenes,
				status: "pending",
				error_message: null,
			})
			.eq("id", videoId);
	});

	fastify.log.info(`✅ Decompose done for project ${videoId} — ${result.scenes.length} scenes`);
}

// ─── Worker setup ─────────────────────────────────────────────────────────────

const PROJECT_QUEUE_CONCURRENCY = 4;

export async function setupProjectWorker(fastify: FastifyInstance) {
	fal.config({ credentials: fastify.config.FAL_KEY });

	const queue = getProjectQueue();

	queue.process(PROJECT_QUEUE_CONCURRENCY, async (job) => {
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

		if (phase === "storyboard") {
			await heartbeatProjectJob(fastify, bullJobId);
			await runStoryboardPhase(fastify, projectId, job.data.userId);
		} else if (phase === "decompose") {
			await heartbeatProjectJob(fastify, bullJobId);
			if (!job.data.decomposeParams) throw new Error("Missing decomposeParams");
			await runDecomposePhase(fastify, projectId, job.data.userId, job.data.decomposeParams);
		} else if (phase === "audio") {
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
