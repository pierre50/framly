import { randomUUID } from "node:crypto";
import type {
	CreateProjectPublicationBody,
	CreateStoryboardProjectBody,
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	FinalVideoVersion,
	GenerateStoryboardBody,
	ProjectAiCall,
	ProjectPublication,
	PublicationPlatform,
	StoryboardSceneBrief,
	UpdateProjectPublicationBody,
	UpdateStoryboardProjectBody,
	UpdateVideoArchiveBody,
	UpdateVideoLastVisitedStepBody,
	UpdateVideoMetaBody,
	Video,
	VideoAudioMode,
	VideoCharacter,
	VideoDirtyStep,
	VideoLanguage,
	VideoListItem,
	VideoScene,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	API_ERROR_CODES,
	getAmbienceTrackById,
	normalizeVideoVisualStyle,
	VIDEO_GENERATION_CANCEL_REQUESTED,
	VIDEO_PROJECT_CREDIT_COST,
} from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { ApiRouteError } from "@/utils/apiErrors";
import type {
	TextGenerationLogEntry,
	TextGenerationProvider,
} from "../../ai/video/decomposePrompt";
import {
	decomposePrompt,
	generateStoryboardPrompt,
} from "../../ai/video/decomposePrompt";
import type { ImageGenerationProvider } from "../../ai/video/generateImage";
import { mapToCamel } from "../../utils/mapping";
import {
	cancelOpenVideoJobs,
	failOpenVideoJobs,
	listOpenVideoJobs,
	type PersistedVideoJobPhase,
} from "../jobs/videoJobStore";
import {
	enqueueVideoGeneration,
	getVideoQueueState,
	hasActiveVideoJob,
	removeQueuedVideoJobs,
} from "../jobs/videoQueue";
import { generateAndStoreNarrationAudio } from "./audio.service";
import { deriveSceneSignals } from "./deriveSceneSignals";
import {
	buildCancelledGenerationState,
	buildInterruptedGenerationState,
	inferGenerationPhase,
} from "./generationCancellation";
import {
	attachProjectAiCallsToProject,
	createProjectAiCall,
	listProjectAiCalls,
} from "./projectAiCallStore";
import { normalizeScenes } from "./sceneNormalization";
import {
	finalizeScenePromptPackages,
	resolveImagePrompt,
	resolveVideoPrompt,
} from "./scenePrompts";

export class VideoService {
	constructor(private fastify: FastifyInstance) {}

	private static readonly ORPHAN_JOB_GRACE_MS = 45_000;
	private static readonly QUEUED_JOB_GRACE_MS = 5 * 60_000;
	private static readonly ORPHAN_JOB_MESSAGE =
		"Le worker a perdu ce job. Relance la generation pour reprendre.";

	private getJobReferenceTime(
		job: Awaited<ReturnType<typeof listOpenVideoJobs>>[number],
	): number {
		return new Date(
			job.last_heartbeat_at ??
				job.started_at ??
				job.updated_at ??
				job.created_at,
		).getTime();
	}

	private getNormalizedVisualStyle(
		visualStyle: VideoVisualStyle | null | undefined,
	): VideoVisualStyle {
		return normalizeVideoVisualStyle(visualStyle);
	}

	private async logTextGeneration(
		projectId: string | undefined,
		entry: TextGenerationLogEntry,
	): Promise<void> {
		await createProjectAiCall(this.fastify, {
			projectId,
			traceGroupId: entry.traceGroupId,
			step: entry.step,
			requestKind: entry.requestKind,
			provider: entry.provider,
			model: entry.model,
			status: entry.status,
			inputTokens: entry.inputTokens,
			outputTokens: entry.outputTokens,
			totalTokens: entry.totalTokens,
			latencyMs: entry.latencyMs,
			startedAt: entry.startedAt,
			finishedAt: entry.finishedAt,
			systemPrompt: entry.systemPrompt,
			userPrompt: entry.userPrompt,
			finalPrompt: entry.finalPrompt,
			requestPayload: entry.requestPayload,
			responsePayload: entry.responsePayload,
			responseText: entry.responseText,
			errorMessage: entry.errorMessage,
			metadata: entry.metadata,
		});
	}

	private async recoverOrphanedGeneration(video: Video): Promise<boolean> {
		const phase = inferGenerationPhase(video.status, video.scenes);
		if (!phase) return false;

		const queueState = await getVideoQueueState(video.id);
		if (queueState.hasActiveJob) {
			return false;
		}

		const openJobs = await listOpenVideoJobs(this.fastify, video.id);
		const phaseJobs = openJobs.filter((job) => job.phase === phase);
		const freshestTimestamp =
			phaseJobs.length > 0
				? Math.max(...phaseJobs.map((job) => this.getJobReferenceTime(job)))
				: new Date(video.updatedAt).getTime();

		if (Date.now() - freshestTimestamp < VideoService.ORPHAN_JOB_GRACE_MS) {
			return false;
		}

		if (
			queueState.hasQueuedJob &&
			Date.now() - freshestTimestamp < VideoService.QUEUED_JOB_GRACE_MS
		) {
			return false;
		}

		if (queueState.hasQueuedJob) {
			await removeQueuedVideoJobs(video.id);
		}

		if (phaseJobs.length > 0) {
			await failOpenVideoJobs(
				this.fastify,
				video.id,
				VideoService.ORPHAN_JOB_MESSAGE,
				phase as PersistedVideoJobPhase,
			);
		}

		const nextState = buildInterruptedGenerationState(
			phase,
			video.scenes,
			VideoService.ORPHAN_JOB_MESSAGE,
		);

		await this.fastify.supabase
			.from("projects")
			.update({
				status: nextState.status,
				error_message: nextState.errorMessage,
				scenes: nextState.scenes,
			})
			.eq("id", video.id);

		return true;
	}

	private resolveAmbienceTrackId(trackId: string | null | undefined) {
		if (!trackId) return null;
		const track = getAmbienceTrackById(trackId);
		if (!track) throw new ApiRouteError(API_ERROR_CODES.ambienceNotFound, 404);
		return track.id;
	}

	private buildProjectTitle(input: string | null | undefined) {
		const normalized = (input ?? "")
			.split(/\r?\n/)
			.map((line) => line.trim())
			.find(Boolean)
			?.replace(/\s+/g, " ");
		if (!normalized) return null;
		if (normalized.length <= 80) return normalized;

		const trimmed = normalized.slice(0, 77).trimEnd();
		return `${trimmed}...`;
	}

	private normalizeStoryboardScenes(
		storyboardScenes: StoryboardSceneBrief[],
	): StoryboardSceneBrief[] {
		return storyboardScenes
			.map((scene, index) => ({
				id: scene.id ?? randomUUID(),
				order: index + 1,
				duration: scene.duration,
				brief: scene.brief.trim().replace(/\s+/g, " "),
			}))
			.filter((scene) => scene.brief.length > 0)
			.slice(0, 7);
	}

	private extractPublicationExternalId(
		platform: PublicationPlatform,
		url: string,
	): string | null {
		try {
			const parsedUrl = new URL(url);

			if (platform === "youtube" || platform === "youtube_short") {
				if (parsedUrl.hostname.includes("youtu.be")) {
					return parsedUrl.pathname.split("/").filter(Boolean)[0] ?? null;
				}
				if (parsedUrl.hostname.includes("youtube.com")) {
					const shortsId = parsedUrl.pathname.match(/\/shorts\/([^/?]+)/)?.[1];
					if (shortsId) return shortsId;
					return parsedUrl.searchParams.get("v");
				}
			}

			if (platform === "tiktok") {
				return parsedUrl.pathname.split("/").filter(Boolean).at(-1) ?? null;
			}
		} catch {
			return null;
		}

		return null;
	}

	private async assertOwnedProject(id: string, userId: string) {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		return project;
	}

	private async listProjectPublications(
		projectId: string,
	): Promise<ProjectPublication[]> {
		const { data, error } = await this.fastify.supabase
			.from("project_publications")
			.select("*")
			.eq("project_id", projectId)
			.order("created_at", { ascending: false });

		if (error) throw new Error(error.message);
		return mapToCamel<ProjectPublication[]>(data ?? []);
	}

	private isVideoEditable(status: string | null | undefined) {
		return ![
			"generating_audio",
			"generating_images",
			"generating_videos",
			"assembling",
		].includes(status ?? "");
	}

	private mergeDirtyStep(
		current: VideoDirtyStep | null | undefined,
		next: VideoDirtyStep,
	): VideoDirtyStep {
		if (!current) return next;
		return Math.min(current, next) as VideoDirtyStep;
	}

	private getReconciledDirtyStep(video: Video): VideoDirtyStep | null {
		if (!video.hasDraftChanges || !video.dirtyFromStep) {
			return video.dirtyFromStep ?? null;
		}

		if (
			video.status === "generating_videos" ||
			video.status === "videos_ready" ||
			video.status === "assembling" ||
			video.status === "done"
		) {
			return Math.max(video.dirtyFromStep, 4) as VideoDirtyStep;
		}

		if (
			video.status === "generating_images" ||
			video.status === "images_ready"
		) {
			return Math.max(video.dirtyFromStep, 3) as VideoDirtyStep;
		}

		if (video.status === "generating_audio" || video.status === "audio_ready") {
			return Math.max(video.dirtyFromStep, 2) as VideoDirtyStep;
		}

		return video.dirtyFromStep;
	}

	private async listFinalVideoVersions(
		videoId: string,
	): Promise<FinalVideoVersion[]> {
		const { data, error } = await this.fastify.supabase
			.from("videos")
			.select("id, project_id, video_url, version_number, created_at")
			.eq("project_id", videoId)
			.order("version_number", { ascending: false });

		if (error) throw new Error(error.message);
		return mapToCamel<FinalVideoVersion[]>(data ?? []);
	}

	private async wasCreditConsumedForVideo(userId: string, videoId: string) {
		const { data, error } = await this.fastify.supabase
			.from("credit_transactions")
			.select("id")
			.eq("user_id", userId)
			.eq("project_id", videoId)
			.eq("reason", "video_generated")
			.maybeSingle();

		if (error) throw error;
		return Boolean(data);
	}

	async getAll(userId: string): Promise<VideoListItem[]> {
		const { data, error } = await this.fastify.supabase
			.from("projects")
			.select(
				"id, title, status, template, prompt, created_at, updated_at, final_video_url, is_favorite, is_archived, archived_at",
			)
			.eq("user_id", userId)
			.order("created_at", { ascending: false })
			.limit(50);

		if (error) throw new Error(error.message);
		return mapToCamel<VideoListItem[]>(data);
	}

	async getById(id: string, userId: string): Promise<Video | null> {
		const fetchVideo = async () => {
			const { data, error } = await this.fastify.supabase
				.from("projects")
				.select("*")
				.eq("id", id)
				.eq("user_id", userId)
				.single();

			if (error) return null;
			const video = mapToCamel<Video>(data);
			const finalVideoVersions = await this.listFinalVideoVersions(id);
			const publications = await this.listProjectPublications(id);
			return {
				...video,
				scenes: normalizeScenes(video.scenes),
				finalVideoVersions,
				publications,
			};
		};

		const video = await fetchVideo();
		if (!video) return null;

		const reconciledDirtyStep = this.getReconciledDirtyStep(video);
		if (
			video.hasDraftChanges &&
			reconciledDirtyStep &&
			reconciledDirtyStep !== video.dirtyFromStep
		) {
			await this.fastify.supabase
				.from("projects")
				.update({ dirty_from_step: reconciledDirtyStep })
				.eq("id", id)
				.eq("user_id", userId);

			return fetchVideo();
		}

		const recovered = await this.recoverOrphanedGeneration(video);
		if (!recovered) return video;

		return fetchVideo();
	}

	async listAiCalls(id: string, userId: string): Promise<ProjectAiCall[]> {
		await this.assertOwnedProject(id, userId);
		return listProjectAiCalls(this.fastify, id);
	}

	async decompose(
		payload: DecomposeVideoBody,
		userId: string,
	): Promise<{ scenes: DecomposedScene[]; traceGroupId: string }> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const traceGroupId = randomUUID();
		if (payload.projectId) {
			await this.assertOwnedProject(payload.projectId, userId);
		}
		const result = await decomposePrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			sceneBriefs: payload.sceneBriefs,
			language: payload.language as VideoLanguage,
			character: payload.character as VideoCharacter,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: (payload.audioMode ?? "narration") as VideoAudioMode,
			keepSourceAudioWhenAvailable:
				payload.keepSourceAudioWhenAvailable ?? false,
			subtitleEnabled: payload.subtitleEnabled ?? true,
			ambienceTrackId: payload.ambienceTrackId ?? null,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
			traceGroupId,
			onTextGenerationLog: (entry) =>
				this.logTextGeneration(payload.projectId, entry),
		});
		if (result.userError) throw new Error(result.userError);
		return { scenes: result.scenes, traceGroupId };
	}

	async generateStoryboard(
		payload: GenerateStoryboardBody,
	): Promise<{ scenes: StoryboardSceneBrief[]; traceGroupId: string }> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const traceGroupId = randomUUID();
		const result = await generateStoryboardPrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			language: payload.language as VideoLanguage,
			character: payload.character as VideoCharacter,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: (payload.audioMode ?? "narration") as VideoAudioMode,
			keepSourceAudioWhenAvailable:
				payload.keepSourceAudioWhenAvailable ?? false,
			subtitleEnabled: payload.subtitleEnabled ?? true,
			ambienceTrackId: payload.ambienceTrackId ?? null,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
			traceGroupId,
			onTextGenerationLog: (entry) => this.logTextGeneration(undefined, entry),
		});
		return { scenes: result.scenes, traceGroupId: result.traceGroupId };
	}

	async createStoryboardDraft(
		userId: string,
		payload: CreateStoryboardProjectBody,
	): Promise<Video> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const storyboardScenes = this.normalizeStoryboardScenes(
			payload.storyboardScenes,
		);
		const { data: profile, error: profileError } = await this.fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) {
			throw new ApiRouteError(API_ERROR_CODES.profileNotFound, 404);
		}
		if (profile.credits < VIDEO_PROJECT_CREDIT_COST) {
			throw new ApiRouteError(API_ERROR_CODES.insufficientCredits, 402);
		}

		const { data, error } = await this.fastify.supabase
			.from("projects")
			.insert({
				user_id: userId,
				title: this.buildProjectTitle(payload.prompt),
				prompt: payload.prompt,
				template: payload.template,
				character: payload.character,
				language: payload.language,
				last_visited_step: 1,
				scene_count: storyboardScenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: payload.audioMode ?? "narration",
				keep_source_audio_when_available:
					payload.keepSourceAudioWhenAvailable ?? false,
				subtitle_enabled: payload.subtitleEnabled ?? true,
				ambience_track_id: this.resolveAmbienceTrackId(payload.ambienceTrackId),
				tone: payload.tone,
				status: "storyboard_ready",
				has_draft_changes: false,
				dirty_from_step: null,
				storyboard_scenes: storyboardScenes,
				scenes: [],
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const video = mapToCamel<Video>(data);

		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: video.id,
			},
		);

		if (consumeError) {
			const creditWasConsumed = await this.wasCreditConsumedForVideo(
				userId,
				video.id,
			);

			if (!creditWasConsumed) {
				await this.fastify.supabase
					.from("projects")
					.delete()
					.eq("id", video.id);
			}

			throw new Error(consumeError.message);
		}

		if (payload.decomposeTraceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: video.id,
				traceGroupId: payload.decomposeTraceGroupId,
			});
		}

		return {
			...video,
			storyboardScenes,
			hasDraftChanges: false,
			dirtyFromStep: null,
			finalVideoVersions: [],
			publications: [],
			scenes: [],
		};
	}

	async updateStoryboard(
		id: string,
		userId: string,
		storyboardScenes: UpdateStoryboardProjectBody["storyboardScenes"],
	): Promise<void> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("status, scenes, target_duration_seconds")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const normalizedStoryboard =
			this.normalizeStoryboardScenes(storyboardScenes);
		const hasMaterializedScenes = normalizeScenes(project.scenes).length > 0;
		const nextStatus =
			project.status === "storyboard_ready" || !hasMaterializedScenes
				? "storyboard_ready"
				: project.status;

		const updatePayload: Record<string, unknown> = {
			storyboard_scenes: normalizedStoryboard,
			scene_count: normalizedStoryboard.length,
			status: nextStatus,
		};
		if (nextStatus === "storyboard_ready") {
			updatePayload.last_visited_step = 1;
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update(updatePayload)
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async previewAudio(
		userId: string,
		scenes: { id: string; narration: string; duration: 5 | 7 | 10 }[],
		videoId: string,
	): Promise<
		{
			audioDurationSeconds: number;
			audioUrl: string;
			id: string;
			narration: string;
			narrationFitAttempts: number;
			narrationFitStatus: "ok" | "too_short" | "too_long";
		}[]
	> {
		const { data: videoData } = await this.fastify.supabase
			.from("projects")
			.select("tone, language")
			.eq("id", videoId)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const results = await Promise.all(
			scenes.map(async (scene) => {
				const audio = await generateAndStoreNarrationAudio(
					this.fastify,
					userId,
					`preview/${userId}/audio/${scene.id}.mp3`,
					scene.narration,
					scene.duration,
					{
						language: videoData.language,
						tone: videoData.tone,
					},
				);
				return { id: scene.id, ...audio };
			}),
		);

		return results;
	}

	async updateScenes(
		id: string,
		userId: string,
		scenes: DecomposedScene[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select(
				"status, user_id, prompt, template, character, visual_style, sub_category, audio_mode, scenes, dirty_from_step",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(video.status)) {
			throw new ApiRouteError(
				API_ERROR_CODES.scenesLockedDuringGeneration,
				409,
			);
		}

		const previousScenes = normalizeScenes(video.scenes);
		const previousScenesById = new Map(
			previousScenes.map((scene) => [scene.id, scene]),
		);
		let dirtyFromStep = (video.dirty_from_step ??
			null) as VideoDirtyStep | null;
		let hasDraftChanges = false;
		const hasNarration = (video.audio_mode ?? "narration") !== "none";
		if (previousScenes.length !== scenes.length) {
			hasDraftChanges = true;
			dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 1);
		}
		const draftResolvedScenes = scenes.map((s) => ({
			...s,
			sceneSignals: deriveSceneSignals({
				...s,
				sourcePrompt: video.prompt,
				visualStyle: video.visual_style,
			}),
			imagePrompt: resolveImagePrompt(s, {
				template: video.template,
				character: video.character,
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			}),
		}));
		const finalizedPromptPackages = finalizeScenePromptPackages(
			draftResolvedScenes,
			{
				template: video.template,
				character: video.character,
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			},
		);

		const updatedScenes: VideoScene[] = scenes.map((s, index) => {
			const previousScene = previousScenesById.get(s.id);
			const resolvedImagePrompt =
				finalizedPromptPackages[index]?.imagePrompt ??
				draftResolvedScenes[index]?.imagePrompt ??
				s.imagePrompt;
			const resolvedVideoPrompt =
				finalizedPromptPackages[index]?.videoPrompt ??
				draftResolvedScenes[index]?.videoPrompt ??
				s.videoPrompt;

			if (!previousScene) {
				hasDraftChanges = true;
				dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 1);
				return {
					...s,
					imagePrompt: resolvedImagePrompt,
					videoPrompt: resolvedVideoPrompt,
					imageUrl: null,
					videoUrl: null,
					audioUrl: s.audioUrl ?? null,
					audioDurationSeconds: s.audioDurationSeconds ?? null,
					narrationFitStatus: s.narrationFitStatus ?? null,
					narrationFitAttempts: s.narrationFitAttempts ?? null,
					promptQualityScore:
						finalizedPromptPackages[index]?.promptQualityScore ?? null,
					promptQualityWarnings:
						finalizedPromptPackages[index]?.promptQualityWarnings ?? null,
					promptRepairApplied:
						finalizedPromptPackages[index]?.promptRepairApplied ?? null,
					audioStale: false,
					imageStale: false,
					videoStale: false,
					status: "pending" as const,
					errorMessage: null,
				};
			}

			const narrationChanged =
				previousScene.narration !== s.narration ||
				previousScene.duration !== s.duration;
			const imagePromptChanged =
				previousScene.imagePrompt !== resolvedImagePrompt;
			const videoPromptChanged =
				previousScene.videoPrompt !== resolvedVideoPrompt;
			const audioStale =
				hasNarration && narrationChanged
					? Boolean(previousScene.audioUrl) || Boolean(previousScene.audioStale)
					: (previousScene.audioStale ?? false);
			const imageStale = imagePromptChanged
				? Boolean(previousScene.imageUrl) || Boolean(previousScene.imageStale)
				: (previousScene.imageStale ?? false);
			const videoStale =
				imagePromptChanged || videoPromptChanged
					? Boolean(previousScene.videoUrl) || Boolean(previousScene.videoStale)
					: (previousScene.videoStale ?? false);

			if (narrationChanged) {
				hasDraftChanges = true;
				dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 1);
			}
			if (imagePromptChanged) {
				hasDraftChanges = true;
				dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 2);
			}
			if (videoPromptChanged) {
				hasDraftChanges = true;
				dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 3);
			}

			return {
				...previousScene,
				...s,
				imagePrompt: resolvedImagePrompt,
				videoPrompt: resolvedVideoPrompt,
				audioUrl: s.audioUrl ?? previousScene.audioUrl ?? null,
				audioDurationSeconds:
					s.audioDurationSeconds ?? previousScene.audioDurationSeconds ?? null,
				narrationFitStatus:
					s.narrationFitStatus ?? previousScene.narrationFitStatus ?? null,
				narrationFitAttempts:
					s.narrationFitAttempts ?? previousScene.narrationFitAttempts ?? null,
				promptQualityScore:
					finalizedPromptPackages[index]?.promptQualityScore ??
					previousScene.promptQualityScore ??
					null,
				promptQualityWarnings:
					finalizedPromptPackages[index]?.promptQualityWarnings ??
					previousScene.promptQualityWarnings ??
					null,
				promptRepairApplied:
					finalizedPromptPackages[index]?.promptRepairApplied ??
					previousScene.promptRepairApplied ??
					null,
				audioStale,
				imageStale,
				videoStale,
				status:
					previousScene.status === "error" && !previousScene.videoUrl
						? "pending"
						: previousScene.status,
				errorMessage:
					narrationChanged || imagePromptChanged || videoPromptChanged
						? null
						: previousScene.errorMessage,
			};
		});

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				scenes: updatedScenes,
				status: video.status === "storyboard_ready" ? "pending" : video.status,
				has_draft_changes: hasDraftChanges || Boolean(dirtyFromStep),
				dirty_from_step: dirtyFromStep,
				error_message: null,
			})
			.eq("id", id);

		if (error) throw new Error(error.message);
	}

	async create(userId: string, payload: CreateVideoBody): Promise<Video> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const { data: profile, error: profileError } = await this.fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) {
			throw new ApiRouteError(API_ERROR_CODES.profileNotFound, 404);
		}
		if (profile.credits < VIDEO_PROJECT_CREDIT_COST) {
			throw new ApiRouteError(API_ERROR_CODES.insufficientCredits, 402);
		}

		const draftResolvedScenes = payload.scenes.map((s) => ({
			...s,
			sceneSignals: deriveSceneSignals({
				...s,
				sourcePrompt: payload.prompt,
				visualStyle,
			}),
			imagePrompt: resolveImagePrompt(s, {
				template: payload.template,
				character: payload.character,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
		}));
		const finalizedPromptPackages = finalizeScenePromptPackages(
			draftResolvedScenes,
			{
				template: payload.template,
				character: payload.character,
				visualStyle,
				sourcePrompt: payload.prompt,
			},
		);

		const scenes: VideoScene[] = payload.scenes.map((s, index) => ({
			...s,
			imagePrompt:
				finalizedPromptPackages[index]?.imagePrompt ??
				draftResolvedScenes[index]?.imagePrompt ??
				s.imagePrompt,
			videoPrompt:
				finalizedPromptPackages[index]?.videoPrompt ??
				draftResolvedScenes[index]?.videoPrompt ??
				s.videoPrompt,
			promptQualityScore:
				finalizedPromptPackages[index]?.promptQualityScore ?? null,
			promptQualityWarnings:
				finalizedPromptPackages[index]?.promptQualityWarnings ?? null,
			promptRepairApplied:
				finalizedPromptPackages[index]?.promptRepairApplied ?? null,
			imageUrl: null,
			videoUrl: null,
			audioUrl: s.audioUrl ?? null,
			audioDurationSeconds: s.audioDurationSeconds ?? null,
			narrationFitStatus: s.narrationFitStatus ?? null,
			narrationFitAttempts: s.narrationFitAttempts ?? null,
			audioStale: false,
			imageStale: false,
			videoStale: false,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { data, error } = await this.fastify.supabase
			.from("projects")
			.insert({
				user_id: userId,
				title: this.buildProjectTitle(payload.prompt),
				prompt: payload.prompt,
				template: payload.template,
				character: payload.character,
				language: payload.language,
				last_visited_step: 1,
				scene_count: payload.scenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: payload.audioMode ?? "narration",
				keep_source_audio_when_available:
					payload.keepSourceAudioWhenAvailable ?? false,
				subtitle_enabled: payload.subtitleEnabled ?? true,
				ambience_track_id: this.resolveAmbienceTrackId(payload.ambienceTrackId),
				tone: payload.tone,
				status: "pending",
				has_draft_changes: false,
				dirty_from_step: null,
				storyboard_scenes: this.normalizeStoryboardScenes(
					payload.scenes.map((scene, index) => ({
						id: scene.id,
						order: index + 1,
						duration: scene.duration,
						brief: scene.narration,
					})),
				),
				scenes,
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const video = mapToCamel<Video>(data);
		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: video.id,
			},
		);

		if (consumeError) {
			const creditWasConsumed = await this.wasCreditConsumedForVideo(
				userId,
				video.id,
			);

			if (!creditWasConsumed) {
				await this.fastify.supabase
					.from("projects")
					.delete()
					.eq("id", video.id);
			}

			throw new Error(consumeError.message);
		}

		if (payload.decomposeTraceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: video.id,
				traceGroupId: payload.decomposeTraceGroupId,
			});
		}

		return {
			...video,
			hasDraftChanges: false,
			dirtyFromStep: null,
			finalVideoVersions: [],
			publications: [],
			scenes: normalizeScenes(video.scenes),
		};
	}

	async rebuild(
		id: string,
		userId: string,
		payload: CreateVideoBody,
	): Promise<void> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const scenes: VideoScene[] = payload.scenes.map((scene) => ({
			...scene,
			imagePrompt: resolveImagePrompt(scene, {
				template: payload.template,
				character: payload.character,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(scene, {
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			imageUrl: null,
			videoUrl: null,
			audioUrl: scene.audioUrl ?? null,
			audioDurationSeconds: scene.audioDurationSeconds ?? null,
			narrationFitStatus: scene.narrationFitStatus ?? null,
			narrationFitAttempts: scene.narrationFitAttempts ?? null,
			audioStale: false,
			imageStale: false,
			videoStale: false,
			status: "pending" as const,
			errorMessage: null,
		}));

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				title: this.buildProjectTitle(payload.prompt),
				prompt: payload.prompt,
				template: payload.template,
				language: payload.language,
				character: payload.character,
				last_visited_step: 1,
				scene_count: payload.scenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: payload.audioMode ?? "narration",
				keep_source_audio_when_available:
					payload.keepSourceAudioWhenAvailable ?? false,
				subtitle_enabled: payload.subtitleEnabled ?? true,
				ambience_track_id: this.resolveAmbienceTrackId(payload.ambienceTrackId),
				tone: payload.tone,
				scenes,
				storyboard_scenes: this.normalizeStoryboardScenes(
					payload.scenes.map((scene, index) => ({
						id: scene.id,
						order: index + 1,
						duration: scene.duration,
						brief: scene.narration,
					})),
				),
				status: "pending",
				has_draft_changes: false,
				dirty_from_step: null,
				error_message: null,
				final_video_url: null,
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);

		if (payload.decomposeTraceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: id,
				traceGroupId: payload.decomposeTraceGroupId,
			});
		}
	}

	async updateLastVisitedStep(
		id: string,
		userId: string,
		lastVisitedStep: UpdateVideoLastVisitedStepBody["lastVisitedStep"],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({ last_visited_step: lastVisitedStep })
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async updateFavorite(
		id: string,
		userId: string,
		isFavorite: boolean,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				is_favorite: isFavorite,
				updated_at: new Date().toISOString(),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async updateArchiveState(
		id: string,
		userId: string,
		isArchived: UpdateVideoArchiveBody["isArchived"],
	): Promise<void> {
		await this.assertOwnedProject(id, userId);

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				is_archived: isArchived,
				archived_at: isArchived ? new Date().toISOString() : null,
				updated_at: new Date().toISOString(),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async updateMeta(
		id: string,
		userId: string,
		payload: UpdateVideoMetaBody,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				title: this.buildProjectTitle(payload.title),
				updated_at: new Date().toISOString(),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async createPublication(
		projectId: string,
		userId: string,
		payload: CreateProjectPublicationBody,
	): Promise<ProjectPublication> {
		await this.assertOwnedProject(projectId, userId);

		const insertPayload = {
			project_id: projectId,
			platform: payload.platform,
			url: payload.url.trim(),
			external_id: this.extractPublicationExternalId(
				payload.platform,
				payload.url.trim(),
			),
			title: payload.title?.trim() || null,
			published_at: payload.publishedAt ?? null,
			view_count: payload.viewCount ?? null,
			like_count: payload.likeCount ?? null,
			comment_count: payload.commentCount ?? null,
			sync_status: "pending" as const,
			sync_error: null,
			last_synced_at: null,
		};

		const { data, error } = await this.fastify.supabase
			.from("project_publications")
			.insert(insertPayload)
			.select("*")
			.single();

		if (error) {
			if (error.code === "23505") {
				throw new ApiRouteError(API_ERROR_CODES.duplicatePublication, 409);
			}
			throw new Error(error.message);
		}

		await this.fastify.supabase
			.from("projects")
			.update({ updated_at: new Date().toISOString() })
			.eq("id", projectId)
			.eq("user_id", userId);

		return mapToCamel<ProjectPublication>(data);
	}

	async updatePublication(
		projectId: string,
		publicationId: string,
		userId: string,
		payload: UpdateProjectPublicationBody,
	): Promise<ProjectPublication> {
		await this.assertOwnedProject(projectId, userId);

		const { data: current, error: currentError } = await this.fastify.supabase
			.from("project_publications")
			.select("*")
			.eq("id", publicationId)
			.eq("project_id", projectId)
			.single();

		if (currentError || !current) {
			throw new ApiRouteError(API_ERROR_CODES.publicationNotFound, 404);
		}

		const nextPlatform = payload.platform ?? current.platform;
		const nextUrl = payload.url?.trim() ?? current.url;
		const updates = {
			platform: nextPlatform,
			url: nextUrl,
			external_id: this.extractPublicationExternalId(nextPlatform, nextUrl),
			title:
				payload.title === undefined
					? current.title
					: payload.title?.trim() || null,
			published_at:
				payload.publishedAt === undefined
					? current.published_at
					: payload.publishedAt,
			view_count:
				payload.viewCount === undefined
					? current.view_count
					: payload.viewCount,
			like_count:
				payload.likeCount === undefined
					? current.like_count
					: payload.likeCount,
			comment_count:
				payload.commentCount === undefined
					? current.comment_count
					: payload.commentCount,
			sync_status: payload.syncStatus ?? current.sync_status,
			sync_error:
				payload.syncError === undefined
					? current.sync_error
					: payload.syncError,
			last_synced_at:
				payload.syncStatus && payload.syncStatus !== "pending"
					? new Date().toISOString()
					: current.last_synced_at,
			updated_at: new Date().toISOString(),
		};

		const { data, error } = await this.fastify.supabase
			.from("project_publications")
			.update(updates)
			.eq("id", publicationId)
			.eq("project_id", projectId)
			.select("*")
			.single();

		if (error) {
			if (error.code === "23505") {
				throw new ApiRouteError(API_ERROR_CODES.duplicatePublication, 409);
			}
			throw new Error(error.message);
		}

		await this.fastify.supabase
			.from("projects")
			.update({ updated_at: new Date().toISOString() })
			.eq("id", projectId)
			.eq("user_id", userId);

		return mapToCamel<ProjectPublication>(data);
	}

	async deletePublication(
		projectId: string,
		publicationId: string,
		userId: string,
	): Promise<void> {
		await this.assertOwnedProject(projectId, userId);

		const { error } = await this.fastify.supabase
			.from("project_publications")
			.delete()
			.eq("id", publicationId)
			.eq("project_id", projectId);

		if (error) throw new Error(error.message);

		await this.fastify.supabase
			.from("projects")
			.update({ updated_at: new Date().toISOString() })
			.eq("id", projectId)
			.eq("user_id", userId);
	}

	async generateImages(
		id: string,
		userId: string,
		sceneIds?: string[],
		imageProvider?: ImageGenerationProvider,
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("status, user_id, audio_mode, scenes, dirty_from_step")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(video.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}
		const audioMode = video.audio_mode ?? "narration";
		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];

		if (sceneIds && validSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}

		await this.fastify.supabase
			.from("projects")
			.update({
				status:
					audioMode === "none" || validSceneIds.length > 0
						? "generating_images"
						: "generating_audio",
				error_message: null,
			})
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "images",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
			imageProvider: imageProvider ?? this.fastify.config.IMAGE_PROVIDER,
		});
	}

	async generateAudio(
		id: string,
		userId: string,
		sceneIds?: string[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("status, user_id, scenes, audio_mode")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if ((video.audio_mode ?? "narration") === "none") {
			throw new ApiRouteError(API_ERROR_CODES.narrationDisabledForVideo, 409);
		}
		if (!this.isVideoEditable(video.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];

		if (sceneIds && validSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}

		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_audio", error_message: null })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "audio",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
		});
	}

	async generateVideos(
		id: string,
		userId: string,
		sceneIds?: string[],
	): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("status, user_id, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		if (!this.isVideoEditable(video.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];
		const allScenesHaveImages =
			scenes.length > 0 &&
			scenes.every(
				(s) => (s.imageUrl && !s.imageStale) || s.status === "error",
			);
		const allTargetScenesHaveImages =
			validSceneIds.length > 0 &&
			validSceneIds.every((sceneId) =>
				scenes.some(
					(scene) =>
						scene.id === sceneId && !!scene.imageUrl && !scene.imageStale,
				),
			);

		if (sceneIds && validSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}

		if (
			validSceneIds.length > 0
				? !allTargetScenesHaveImages
				: video.status !== "images_ready" && !allScenesHaveImages
		) {
			throw new ApiRouteError(API_ERROR_CODES.imagesNotReady, 409);
		}

		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_videos", error_message: null })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "videos",
			sceneIds: validSceneIds.length > 0 ? validSceneIds : undefined,
		});
	}

	async regenerateImage(
		id: string,
		userId: string,
		sceneIndex: number,
		imagePrompt?: string,
		imageProvider?: ImageGenerationProvider,
	): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("projects")
			.select(
				"scenes, user_id, character, prompt, template, visual_style, status, dirty_from_step",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(videoData.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(videoData.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		const nextImagePrompt = resolveImagePrompt(
			{
				narration: scene.narration,
				imagePrompt: imagePrompt ?? scene.imagePrompt,
			},
			{
				character:
					(videoData.character as VideoCharacter | null | undefined) ?? "none",
				template: videoData.template as VideoTemplate | undefined,
				visualStyle: videoData.visual_style ?? "none",
				sourcePrompt:
					(videoData.prompt as string | null | undefined) ?? scene.narration,
			},
		);
		scenes[sceneIndex] = {
			...scene,
			imagePrompt: nextImagePrompt,
			imageStale: false,
			videoStale: true,
			status: "generating_image",
			errorMessage: null,
		};
		await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(videoData.dirty_from_step ?? null) as VideoDirtyStep | null,
					3,
				),
			})
			.eq("id", id);
		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_images" })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "images",
			sceneIds: [scene.id],
			imageProvider: imageProvider ?? this.fastify.config.IMAGE_PROVIDER,
		});
	}

	async regenerateVideo(
		id: string,
		userId: string,
		sceneIndex: number,
		videoPrompt?: string,
	): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("projects")
			.select("scenes, user_id, prompt, visual_style, status, dirty_from_step")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(videoData.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(videoData.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		if (!scene.imageUrl || scene.imageStale) {
			throw new ApiRouteError(API_ERROR_CODES.imageRequiredForVideo, 409);
		}
		const nextVideoPrompt = resolveVideoPrompt(
			{
				narration: scene.narration,
				imagePrompt: scene.imagePrompt,
				videoPrompt: videoPrompt ?? scene.videoPrompt,
			},
			{
				visualStyle: videoData.visual_style ?? "none",
				sourcePrompt: videoData.prompt ?? null,
			},
		);

		scenes[sceneIndex] = {
			...scene,
			videoPrompt: nextVideoPrompt,
			videoStale: false,
			status: "generating_video",
			errorMessage: null,
		};
		await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(videoData.dirty_from_step ?? null) as VideoDirtyStep | null,
					4,
				),
			})
			.eq("id", id);
		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_videos" })
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "videos",
			sceneIds: [scene.id],
		});
	}

	async retryAssembly(id: string, userId: string): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("projects")
			.select("scenes, status, ambience_track_id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const scenes = normalizeScenes(videoData.scenes);
		const hasOutdatedAssemblyScene = scenes.some(
			(scene) =>
				scene.status !== "error" && !!scene.videoUrl && scene.audioStale,
		);
		if (hasOutdatedAssemblyScene) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}
		const doneScenes = scenes.filter(
			(scene) =>
				scene.videoUrl && !scene.audioStale && scene.status !== "error",
		);

		if (doneScenes.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noSceneAvailableForAssembly, 409);
		}

		await this.fastify.supabase
			.from("projects")
			.update({
				status: "assembling",
				error_message: null,
			})
			.eq("id", id);

		await enqueueVideoGeneration({
			videoId: id,
			userId,
			phase: "assemble",
		});
	}

	async cancelGeneration(id: string, userId: string): Promise<void> {
		const { data: videoData } = await this.fastify.supabase
			.from("projects")
			.select("status, scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const phase = inferGenerationPhase(
			videoData.status,
			normalizeScenes(videoData.scenes),
		);
		if (!phase) return;

		await this.fastify.supabase
			.from("projects")
			.update({ error_message: VIDEO_GENERATION_CANCEL_REQUESTED })
			.eq("id", id);

		await removeQueuedVideoJobs(id);
		await cancelOpenVideoJobs(
			this.fastify,
			id,
			phase as PersistedVideoJobPhase,
		);

		if (await hasActiveVideoJob(id)) {
			return;
		}

		const scenes = normalizeScenes(videoData.scenes);
		const cancelled = buildCancelledGenerationState(phase, scenes);

		await this.fastify.supabase
			.from("projects")
			.update({
				error_message: cancelled.errorMessage,
				scenes: cancelled.scenes,
				status: cancelled.status,
			})
			.eq("id", id);
	}

	async delete(id: string, userId: string): Promise<void> {
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const { data: files } = await this.fastify.supabase.storage
			.from("videos")
			.list(`${userId}/${id}`);

		if (files && files.length > 0) {
			const paths = files.map((f) => `${userId}/${id}/${f.name}`);
			await this.fastify.supabase.storage.from("videos").remove(paths);
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.delete()
			.eq("id", id);

		if (error) throw new Error(error.message);
	}
}
