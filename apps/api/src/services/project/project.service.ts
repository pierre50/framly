import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type {
	CreateProjectBody,
	CreateProjectDraftBody,
	CreateProjectPublicationBody,
	CreateStoryboardProjectBody,
	DecomposedScene,
	DecomposeProjectBody,
	FinalVideoVersion,
	GenerateStoryboardBody,
	Project,
	ProjectAiCall,
	ProjectBriefAnalysis,
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectDirtyStep,
	ProjectLanguage,
	ProjectListItem,
	ProjectOutputLanguage,
	ProjectPublication,
	ProjectVoiceGender,
	PublicationPlatform,
	SceneDurationOption,
	StoryboardSceneBrief,
	TargetDurationOption,
	UpdateProjectArchiveBody,
	UpdateProjectLastVisitedStepBody,
	UpdateProjectMetaBody,
	UpdateProjectPublicationBody,
	UpdateProjectSetupBody,
	UpdateStoryboardProjectBody,
	VideoAudioMode,
	VideoCharacter,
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
import { execa } from "execa";
import type { FastifyInstance } from "fastify";
import ffmpegStatic from "ffmpeg-static";
import { ApiRouteError } from "@/utils/apiErrors";
import { analyzeProjectBrief } from "../../ai/project/analyzeProjectBrief";
import { generateProjectBible } from "../../ai/project/bible/projectBible";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";
import type {
	TextGenerationLogEntry,
	TextGenerationProvider,
} from "../../ai/project/decomposePrompt";
import {
	decomposePrompt,
	generateStoryboardPrompt,
} from "../../ai/project/decomposePrompt";
import type { ImageGenerationProvider } from "../../ai/project/generateImage";
import { finalizeScenePromptPackages } from "../../ai/project/prompts/scenePrompts";
import { mapToCamel } from "../../utils/mapping";
import {
	cancelOpenProjectJobs,
	listOpenProjectJobs,
	type PersistedProjectJobPhase,
} from "../jobs/projectJobStore";
import {
	enqueueProjectGeneration,
	hasActiveProjectJob,
	removeQueuedProjectJobs,
} from "../jobs/projectQueue";
import { ProfileAudioService } from "../profile-audio.service";
import { ProjectCharacterReferenceService } from "../project-character-reference.service";
import { generateAndStoreNarrationAudio } from "./audio.service";
import {
	buildCancelledGenerationState,
	inferGenerationPhase,
} from "./generationCancellation";
import {
	buildProjectTitle as buildProjectTitleValue,
	extractPublicationExternalId as extractPublicationExternalIdValue,
	mapProjectRecord as mapProjectRecordValue,
	normalizeOutputLanguages,
	normalizeProjectBriefAnalysis,
	normalizeSocialHashtags,
	normalizeYoutubeDescription,
	normalizeStoryboardScenes as normalizeStoryboardScenesValue,
} from "./project.mapper";
import {
	attachProjectAiCallsToProject,
	createProjectAiCall,
	listProjectAiCalls,
} from "./projectAiCallStore";
import { recoverOrphanedGeneration as recoverOrphanedGenerationValue } from "./projectGenerationRecovery";
import { normalizeScenes } from "./sceneNormalization";

export class ProjectService {
	private profileAudioService: ProfileAudioService;
	private projectCharacterReferenceService: ProjectCharacterReferenceService;

	constructor(private fastify: FastifyInstance) {
		this.profileAudioService = new ProfileAudioService(fastify);
		this.projectCharacterReferenceService =
			new ProjectCharacterReferenceService(fastify);
	}

	private readonly sceneAssetContentTypes = {
		image: "image/png",
		video: "video/mp4",
		audio: "audio/mpeg",
	} as const;

	private async measureVideoDuration(inputPath: string): Promise<number> {
		if (!ffmpegStatic) {
			throw new Error("FFmpeg binaire introuvable pour mesurer la durée vidéo");
		}

		const result = await execa(ffmpegStatic, ["-i", inputPath], {
			reject: false,
		});
		const output = `${result.stdout}\n${result.stderr}`;
		const match = output.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
		if (!match) {
			throw new Error("Impossible de mesurer la durée de la vidéo source");
		}

		const hours = Number(match[1]);
		const minutes = Number(match[2]);
		const seconds = Number(match[3]);
		return hours * 3600 + minutes * 60 + seconds;
	}

	private async extractLastVideoFrame(videoBuffer: Buffer): Promise<Buffer> {
		if (!ffmpegStatic) {
			throw new Error(
				"FFmpeg binaire introuvable pour extraire la dernière frame",
			);
		}

		const tmpDir = await fs.mkdtemp(
			path.join(os.tmpdir(), "framly-scene-frame-"),
		);
		const inputPath = path.join(tmpDir, "input-video");
		const outputPath = path.join(tmpDir, "last-frame.png");

		try {
			await fs.writeFile(inputPath, videoBuffer);
			const duration = await this.measureVideoDuration(inputPath);
			const seekSeconds = Math.max(duration - 0.08, 0);

			await execa(ffmpegStatic, [
				"-y",
				"-ss",
				String(seekSeconds),
				"-i",
				inputPath,
				"-frames:v",
				"1",
				"-update",
				"1",
				outputPath,
			]);

			return await fs.readFile(outputPath);
		} finally {
			await fs.rm(tmpDir, { recursive: true, force: true });
		}
	}

	private extractStoragePathFromPublicUrl(url: string): string | null {
		try {
			const parsedUrl = new URL(url);
			const marker = "/storage/v1/object/public/videos/";
			const markerIndex = parsedUrl.pathname.indexOf(marker);
			if (markerIndex === -1) return null;

			return decodeURIComponent(
				parsedUrl.pathname.slice(markerIndex + marker.length),
			);
		} catch {
			return null;
		}
	}

	private async resolveSceneAssetBuffer(
		assetUrl: string,
	): Promise<{ buffer: Buffer; contentType: string | null }> {
		const storagePath = this.extractStoragePathFromPublicUrl(assetUrl);
		if (storagePath) {
			const { data, error } = await this.fastify.supabase.storage
				.from("videos")
				.download(storagePath);

			if (error) throw new Error(error.message);

			const arrayBuffer = await data.arrayBuffer();
			return {
				buffer: Buffer.from(arrayBuffer),
				contentType: data.type || null,
			};
		}

		const response = await fetch(assetUrl);
		if (!response.ok) {
			throw new Error(`Failed to download asset: ${response.status}`);
		}

		const arrayBuffer = await response.arrayBuffer();
		return {
			buffer: Buffer.from(arrayBuffer),
			contentType: response.headers.get("content-type"),
		};
	}

	private getSceneAssetDownloadName(
		sceneIndex: number,
		asset: "image" | "video" | "audio",
		assetUrl: string,
		contentType: string | null,
	): string {
		const extensionByType = {
			image: "png",
			video: "mp4",
			audio: "mp3",
		} as const;

		const extensionByContentType: Record<string, string> = {
			"image/jpeg": "jpg",
			"image/png": "png",
			"image/webp": "webp",
			"video/mp4": "mp4",
			"video/quicktime": "mov",
			"video/webm": "webm",
			"audio/mpeg": "mp3",
			"audio/mp3": "mp3",
			"audio/wav": "wav",
		};

		const normalizedContentType = contentType
			?.split(";")[0]
			?.trim()
			.toLowerCase();
		const fromContentType = normalizedContentType
			? extensionByContentType[normalizedContentType]
			: null;
		if (fromContentType) {
			return `scene-${sceneIndex + 1}-${asset}.${fromContentType}`;
		}

		try {
			const pathname = new URL(assetUrl).pathname;
			const fromPath = pathname.split(".").pop()?.trim().toLowerCase();
			if (fromPath && /^[a-z0-9]+$/.test(fromPath)) {
				return `scene-${sceneIndex + 1}-${asset}.${fromPath}`;
			}
		} catch {
			// Ignore invalid URLs and fall back to the default extension.
		}

		return `scene-${sceneIndex + 1}-${asset}.${extensionByType[asset]}`;
	}

	private getProjectVideoDownloadName(
		project: {
			title?: string | null;
			prompt?: string | null;
		},
		language?: "fr" | "en" | null,
		contentType?: string | null,
	): string {
		const rawName = (project.title || project.prompt || "framly-video").trim();
		const normalizedName =
			rawName
				.normalize("NFD")
				.replace(/[\u0300-\u036f]/g, "")
				.replace(/[^a-zA-Z0-9]+/g, "-")
				.replace(/^-+|-+$/g, "")
				.toLowerCase() || "framly-video";
		const languageSuffix = language ? `-${language}` : "";
		const normalizedContentType = contentType
			?.split(";")[0]
			?.trim()
			.toLowerCase();
		const extension =
			normalizedContentType === "video/quicktime"
				? "mov"
				: normalizedContentType === "video/webm"
					? "webm"
					: "mp4";

		return `${normalizedName}${languageSuffix}.${extension}`;
	}

	private getNormalizedVisualStyle(
		visualStyle: VideoVisualStyle | null | undefined,
	): VideoVisualStyle {
		return normalizeVideoVisualStyle(visualStyle);
	}

	private isStreetInterview(
		visualStyle: VideoVisualStyle | null | undefined,
		briefAnalysis?: ProjectBriefAnalysis | null,
	): boolean {
		if (
			briefAnalysis?.format === "street_interview" ||
			briefAnalysis?.cameraMode === "fixed_interview"
		) {
			return true;
		}
		return this.getNormalizedVisualStyle(visualStyle) === "street_interview";
	}

	private isVlogBriefAnalysis(
		briefAnalysis: ProjectBriefAnalysis | null | undefined,
	): boolean {
		return (
			briefAnalysis?.format === "vlog" ||
			briefAnalysis?.cameraMode === "phone_vlog"
		);
	}

	private resolveProjectOutputLanguages(
		visualStyle: VideoVisualStyle | null | undefined,
		outputLanguages: ProjectOutputLanguage[] | undefined,
		sourceLanguage: ProjectLanguage,
		briefAnalysis?: ProjectBriefAnalysis | null,
	): ProjectOutputLanguage[] {
		if (this.isStreetInterview(visualStyle, briefAnalysis)) {
			return [sourceLanguage];
		}
		return this.resolveOutputLanguages(outputLanguages, sourceLanguage);
	}

	private resolveAudioMode(
		visualStyle: VideoVisualStyle | null | undefined,
		audioMode: VideoAudioMode | undefined,
		briefAnalysis?: ProjectBriefAnalysis | null,
	): VideoAudioMode {
		return this.isStreetInterview(visualStyle, briefAnalysis)
			? "none"
			: (audioMode ?? "narration");
	}

	private resolveKeepSourceAudio(
		visualStyle: VideoVisualStyle | null | undefined,
		keepSourceAudioWhenAvailable: boolean | undefined,
		briefAnalysis?: ProjectBriefAnalysis | null,
	): boolean {
		return this.isStreetInterview(visualStyle, briefAnalysis)
			? true
			: (keepSourceAudioWhenAvailable ?? false);
	}

	private resolveToneFromBriefAnalysis(
		briefAnalysis: ProjectBriefAnalysis | null | undefined,
	): VideoTone {
		return briefAnalysis?.productionHints.recommendedTone ?? "serious";
	}

	private resolveVoiceGender(
		voiceGender: ProjectVoiceGender | null | undefined,
	): ProjectVoiceGender {
		return voiceGender === "female" ? "female" : "male";
	}

	private getUploadExtension(contentType: string, fileName?: string): string {
		const byMimeType: Record<string, string> = {
			"image/jpeg": "jpg",
			"image/png": "png",
			"image/webp": "webp",
			"video/mp4": "mp4",
			"video/quicktime": "mov",
			"video/webm": "webm",
		};
		const mimeExtension = byMimeType[contentType];
		if (mimeExtension) return mimeExtension;

		const nameExtension = fileName?.split(".").pop()?.trim().toLowerCase();
		return nameExtension && /^[a-z0-9]+$/.test(nameExtension)
			? nameExtension
			: "bin";
	}

	private async uploadSceneAsset(
		storagePath: string,
		buffer: Buffer,
		contentType: string,
	): Promise<string> {
		const { error } = await this.fastify.supabase.storage
			.from("videos")
			.upload(storagePath, buffer, {
				contentType,
				upsert: true,
			});

		if (error) throw new Error(error.message);

		const { data } = this.fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		return `${data.publicUrl}?v=${Date.now()}`;
	}

	async downloadSceneAsset(
		id: string,
		userId: string,
		sceneIndex: number,
		asset: "image" | "video" | "audio",
	): Promise<{
		buffer: Buffer;
		contentType: string;
		fileName: string;
	}> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("scenes")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const scenes = normalizeScenes(project.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}

		const assetUrl =
			asset === "image"
				? scene.imageUrl
				: asset === "video"
					? scene.videoUrl
					: scene.audioUrl;
		if (!assetUrl) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}

		const { buffer, contentType } =
			await this.resolveSceneAssetBuffer(assetUrl);
		return {
			buffer,
			contentType: contentType ?? this.sceneAssetContentTypes[asset],
			fileName: this.getSceneAssetDownloadName(
				sceneIndex,
				asset,
				assetUrl,
				contentType,
			),
		};
	}

	async downloadFinalVideo(
		id: string,
		userId: string,
		options?: {
			language?: "fr" | "en";
			versionId?: string;
		},
	): Promise<{
		buffer: Buffer;
		contentType: string;
		fileName: string;
	}> {
		const { data: project, error: projectError } = await this.fastify.supabase
			.from("projects")
			.select("title, prompt, language, final_video_url")
			.eq("id", id)
			.eq("user_id", userId)
			.maybeSingle();

		if (projectError) throw new Error(projectError.message);
		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		let assetUrl: string | null = null;
		let assetLanguage: "fr" | "en" = project.language === "en" ? "en" : "fr";

		if (options?.versionId) {
			const { data: version, error } = await this.fastify.supabase
				.from("videos")
				.select("video_url, language")
				.eq("id", options.versionId)
				.eq("project_id", id)
				.maybeSingle();

			if (error) throw new Error(error.message);
			assetUrl = version?.video_url ?? null;
			assetLanguage = version?.language === "en" ? "en" : "fr";
			if (!assetUrl) {
				throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
			}
		} else if (options?.language) {
			const { data: version, error } = await this.fastify.supabase
				.from("videos")
				.select("video_url, language")
				.eq("project_id", id)
				.eq("language", options.language)
				.order("version_number", { ascending: false })
				.limit(1)
				.maybeSingle();

			if (error) throw new Error(error.message);
			assetUrl = version?.video_url ?? null;
			assetLanguage = version?.language === "en" ? "en" : "fr";
			if (!assetUrl) {
				throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
			}
		}

		if (!assetUrl && typeof project.final_video_url === "string") {
			assetUrl = project.final_video_url;
		}

		if (!assetUrl) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const { buffer, contentType } =
			await this.resolveSceneAssetBuffer(assetUrl);

		return {
			buffer,
			contentType: contentType ?? "video/mp4",
			fileName: this.getProjectVideoDownloadName(
				{
					title: typeof project.title === "string" ? project.title : null,
					prompt: typeof project.prompt === "string" ? project.prompt : null,
				},
				assetLanguage,
				contentType,
			),
		};
	}

	private async logTextGeneration(
		projectId: string | undefined,
		entry: TextGenerationLogEntry,
	): Promise<void> {
		try {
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
		} catch (error) {
			this.fastify.log.warn(
				{ error, entry },
				"Unable to persist AI text call log",
			);
		}
	}

	private async recoverOrphanedGeneration(project: Project): Promise<boolean> {
		return recoverOrphanedGenerationValue(this.fastify, project);
	}

	private resolveAmbienceTrackId(trackId: string | null | undefined) {
		if (!trackId) return null;
		const track = getAmbienceTrackById(trackId);
		if (!track) throw new ApiRouteError(API_ERROR_CODES.ambienceNotFound, 404);
		return track.id;
	}

	private async resolveAmbienceSelection(
		userId: string,
		params: {
			ambienceTrackId?: string | null;
			customAmbienceTrackId?: string | null;
		},
	): Promise<{
		ambienceTrackId: string | null;
		customAmbienceTrackId: string | null;
	}> {
		const ambienceTrackId = this.resolveAmbienceTrackId(params.ambienceTrackId);
		const customAmbienceTrackId = params.customAmbienceTrackId ?? null;

		if (ambienceTrackId && customAmbienceTrackId) {
			throw new ApiRouteError(API_ERROR_CODES.validationError, 400);
		}

		if (!customAmbienceTrackId) {
			return {
				ambienceTrackId,
				customAmbienceTrackId: null,
			};
		}

		await this.profileAudioService.getOwnedTrack(customAmbienceTrackId, userId);
		return {
			ambienceTrackId: null,
			customAmbienceTrackId,
		};
	}

	private buildProjectTitle(input: string | null | undefined) {
		return buildProjectTitleValue(input);
	}

	private normalizeCharacterProfile(
		profile: unknown,
	): ProjectCharacterProfile | null {
		return normalizeCharacterProfile(profile);
	}

	private normalizeContinuityBible(
		input: unknown,
	): ProjectContinuityBible | null {
		return normalizeContinuityBible(input);
	}

	private mapProjectRecord(data: Record<string, unknown>): Project {
		return mapProjectRecordValue(data);
	}

	private resolveOutputLanguages(
		value: ProjectOutputLanguage[] | null | undefined,
		sourceLanguage: ProjectLanguage,
	): ProjectOutputLanguage[] {
		return normalizeOutputLanguages(value, sourceLanguage);
	}

	private normalizeStoryboardScenes(
		storyboardScenes: StoryboardSceneBrief[],
	): StoryboardSceneBrief[] {
		return normalizeStoryboardScenesValue(storyboardScenes);
	}

	private extractPublicationExternalId(
		platform: PublicationPlatform,
		url: string,
	): string | null {
		return extractPublicationExternalIdValue(platform, url);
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

	private isImageGenerationEditable(status: string | null | undefined) {
		return !["generating_audio", "generating_videos", "assembling"].includes(
			status ?? "",
		);
	}

	private isVideoGenerationEditable(status: string | null | undefined) {
		return !["generating_audio", "generating_images", "assembling"].includes(
			status ?? "",
		);
	}

	private async getOpenSceneLocks(
		projectId: string,
		phase: PersistedProjectJobPhase,
	): Promise<{ allScenes: boolean; sceneIds: Set<string> }> {
		const openJobs = await listOpenProjectJobs(this.fastify, projectId);
		const phaseJobs = openJobs.filter((job) => job.phase === phase);
		const sceneIds = new Set<string>();
		let allScenes = false;

		for (const job of phaseJobs) {
			const rawSceneIds = job.meta?.sceneIds;
			if (!Array.isArray(rawSceneIds) || rawSceneIds.length === 0) {
				allScenes = true;
				continue;
			}
			for (const sceneId of rawSceneIds) {
				if (typeof sceneId === "string" && sceneId.length > 0) {
					sceneIds.add(sceneId);
				}
			}
		}

		return { allScenes, sceneIds };
	}

	private filterUnlockedSceneIds(
		requestedSceneIds: string[],
		locks: { allScenes: boolean; sceneIds: Set<string> },
	) {
		if (locks.allScenes) return [];
		return requestedSceneIds.filter((sceneId) => !locks.sceneIds.has(sceneId));
	}

	private mergeDirtyStep(
		current: ProjectDirtyStep | null | undefined,
		next: ProjectDirtyStep,
	): ProjectDirtyStep {
		if (!current) return next;
		return Math.min(current, next) as ProjectDirtyStep;
	}

	private getReconciledDirtyStep(project: Project): ProjectDirtyStep | null {
		if (!project.hasDraftChanges || !project.dirtyFromStep) {
			return project.dirtyFromStep ?? null;
		}

		if (
			project.status === "generating_videos" ||
			project.status === "videos_ready" ||
			project.status === "assembling" ||
			project.status === "done"
		) {
			return Math.max(project.dirtyFromStep, 4) as ProjectDirtyStep;
		}

		if (
			project.status === "generating_images" ||
			project.status === "images_ready"
		) {
			return Math.max(project.dirtyFromStep, 3) as ProjectDirtyStep;
		}

		if (
			project.status === "generating_audio" ||
			project.status === "audio_ready"
		) {
			return Math.max(project.dirtyFromStep, 2) as ProjectDirtyStep;
		}

		return project.dirtyFromStep;
	}

	private getSetupDirtyStepImpact(params: {
		current: {
			audioMode: VideoAudioMode;
			voiceGender: ProjectVoiceGender;
			outputLanguages: ProjectOutputLanguage[];
			keepSourceAudioWhenAvailable: boolean;
			subtitleEnabled: boolean;
			ambienceTrackId: string | null;
			customAmbienceTrackId: string | null;
			template: VideoTemplate;
			targetDurationSeconds: number | null;
		};
		next: {
			audioMode: VideoAudioMode;
			voiceGender: ProjectVoiceGender;
			outputLanguages: ProjectOutputLanguage[];
			keepSourceAudioWhenAvailable: boolean;
			subtitleEnabled: boolean;
			ambienceTrackId: string | null;
			customAmbienceTrackId: string | null;
			template: VideoTemplate;
			targetDurationSeconds: number | null;
		};
	}): ProjectDirtyStep | null {
		const { current, next } = params;

		if (
			current.template !== next.template ||
			current.targetDurationSeconds !== next.targetDurationSeconds
		) {
			return 1;
		}

		if (
			current.audioMode !== next.audioMode ||
			current.voiceGender !== next.voiceGender
		) {
			return 1;
		}

		if (
			current.keepSourceAudioWhenAvailable !==
				next.keepSourceAudioWhenAvailable ||
			current.subtitleEnabled !== next.subtitleEnabled ||
			current.ambienceTrackId !== next.ambienceTrackId ||
			current.customAmbienceTrackId !== next.customAmbienceTrackId ||
			JSON.stringify(current.outputLanguages) !==
				JSON.stringify(next.outputLanguages)
		) {
			return 4;
		}

		return null;
	}

	private async listFinalVideoVersions(
		videoId: string,
	): Promise<FinalVideoVersion[]> {
		const { data, error } = await this.fastify.supabase
			.from("videos")
			.select("id, project_id, video_url, version_number, language, created_at")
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

	private async ensureProjectCreditConsumed(
		userId: string,
		projectId: string,
	): Promise<void> {
		const { data: profile, error: profileError } = await this.fastify.supabase
			.from("profiles")
			.select("credits")
			.eq("id", userId)
			.single();

		if (profileError || !profile) {
			throw new ApiRouteError(API_ERROR_CODES.profileNotFound, 404);
		}

		const creditWasConsumed = await this.wasCreditConsumedForVideo(
			userId,
			projectId,
		);
		if (creditWasConsumed) {
			return;
		}

		if (profile.credits < VIDEO_PROJECT_CREDIT_COST) {
			throw new ApiRouteError(API_ERROR_CODES.insufficientCredits, 402);
		}

		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: projectId,
			},
		);

		if (consumeError) {
			const consumedAfterError = await this.wasCreditConsumedForVideo(
				userId,
				projectId,
			);
			if (!consumedAfterError) {
				throw new Error(consumeError.message);
			}
		}
	}

	async getAll(userId: string): Promise<ProjectListItem[]> {
		const { data, error } = await this.fastify.supabase
			.from("projects")
			.select(
				"id, title, status, template, prompt, created_at, updated_at, final_video_url, is_favorite, is_archived, archived_at",
			)
			.eq("user_id", userId)
			.order("created_at", { ascending: false })
			.limit(50);

		if (error) throw new Error(error.message);
		return mapToCamel<ProjectListItem[]>(data);
	}

	async getById(id: string, userId: string): Promise<Project | null> {
		const fetchProject = async () => {
			const { data, error } = await this.fastify.supabase
				.from("projects")
				.select("*")
				.eq("id", id)
				.eq("user_id", userId)
				.single();

			if (error) return null;
			const project = this.mapProjectRecord(data as Record<string, unknown>);
			const finalVideoVersions = await this.listFinalVideoVersions(id);
			const publications = await this.listProjectPublications(id);
			const characterReferenceImages =
				await this.projectCharacterReferenceService.listByProjectId(id, userId);
			return {
				...project,
				characterReferenceImages,
				scenes: normalizeScenes(project.scenes),
				finalVideoVersions,
				publications,
			};
		};

		const project = await fetchProject();
		if (!project) return null;

		const reconciledDirtyStep = this.getReconciledDirtyStep(project);
		if (
			project.hasDraftChanges &&
			reconciledDirtyStep &&
			reconciledDirtyStep !== project.dirtyFromStep
		) {
			await this.fastify.supabase
				.from("projects")
				.update({ dirty_from_step: reconciledDirtyStep })
				.eq("id", id)
				.eq("user_id", userId);

			return fetchProject();
		}

		const recovered = await this.recoverOrphanedGeneration(project);
		if (!recovered) return project;

		return fetchProject();
	}

	async listAiCalls(id: string, userId: string): Promise<ProjectAiCall[]> {
		await this.assertOwnedProject(id, userId);
		return listProjectAiCalls(this.fastify, id);
	}

	async decompose(
		payload: DecomposeProjectBody,
		userId: string,
	): Promise<{ scenes: DecomposedScene[]; traceGroupId: string }> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const character: VideoCharacter = "none";
		const traceGroupId = randomUUID();
		let sceneBriefs = payload.sceneBriefs;
		let briefAnalysis = payload.briefAnalysis ?? null;
		let casting: ProjectCharacterProfile[] = [];
		let continuity: ProjectContinuityBible | null = null;
		if (payload.projectId) {
			await this.assertOwnedProject(payload.projectId, userId);
			const { data: projectData } = await this.fastify.supabase
				.from("projects")
				.select("casting, continuity, storyboard_scenes, brief_analysis")
				.eq("id", payload.projectId)
				.eq("user_id", userId)
				.single();
			if (projectData) {
				briefAnalysis =
					briefAnalysis ??
					normalizeProjectBriefAnalysis(projectData.brief_analysis);
				casting = Array.isArray(projectData.casting)
					? projectData.casting
							.map((profile) => this.normalizeCharacterProfile(profile))
							.filter((profile): profile is ProjectCharacterProfile =>
								Boolean(profile),
							)
					: [];
				continuity = this.normalizeContinuityBible(projectData.continuity);
				if (!sceneBriefs?.length) {
					sceneBriefs = this.normalizeStoryboardScenes(
						(projectData.storyboard_scenes as StoryboardSceneBrief[] | null) ??
							[],
					);
				}
			}
		}
		if (sceneBriefs?.length) {
			const bible = await generateProjectBible({
				prompt: payload.prompt,
				storyboardScenes: this.normalizeStoryboardScenes(sceneBriefs),
				language: payload.language as ProjectLanguage,
				template: payload.template as VideoTemplate,
				tone: payload.tone as VideoTone,
				visualStyle,
				character,
				briefAnalysis,
				provider: (this.fastify.config.TEXT_PROVIDER ||
					this.fastify.config.DECOMPOSE_PROVIDER ||
					"openai") as TextGenerationProvider,
				openaiApiKey: this.fastify.config.OPENAI_API_KEY,
				falApiKey: this.fastify.config.FAL_KEY,
				anthropicApiKey: this.fastify.config.ANTHROPIC_API_KEY,
				fakeData: this.fastify.config.FAKE_DATA,
				traceGroupId,
				onTextGenerationLog: (entry) =>
					this.logTextGeneration(payload.projectId, entry),
			});
			sceneBriefs = bible.storyboardScenes;
			casting = bible.casting;
			continuity = bible.continuity;
			if (payload.projectId) {
				await this.fastify.supabase
					.from("projects")
					.update({
						storyboard_scenes: sceneBriefs,
						casting: casting,
						continuity: continuity,
					})
					.eq("id", payload.projectId)
					.eq("user_id", userId);
			}
		}
		const result = await decomposePrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			sceneBriefs,
			language: payload.language as ProjectLanguage,
			character,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: this.resolveAudioMode(
				visualStyle,
				payload.audioMode,
				briefAnalysis,
			) as VideoAudioMode,
			keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
				visualStyle,
				payload.keepSourceAudioWhenAvailable,
				briefAnalysis,
			),
			subtitleEnabled: payload.subtitleEnabled ?? true,
			ambienceTrackId: payload.ambienceTrackId ?? null,
			briefAnalysis,
			casting,
			continuity,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId,
			onTextGenerationLog: (entry) =>
				this.logTextGeneration(payload.projectId, entry),
		});
		if (result.userError) {
			throw new ApiRouteError(
				API_ERROR_CODES.decomposeFailed,
				422,
				result.userError,
			);
		}
		return { scenes: result.scenes, traceGroupId };
	}

	async enqueueDecompose(
		projectId: string,
		userId: string,
		payload: DecomposeProjectBody,
	): Promise<void> {
		await this.assertOwnedProject(projectId, userId);

		const { data: projectData } = await this.fastify.supabase
			.from("projects")
			.select("brief_analysis")
			.eq("id", projectId)
			.eq("user_id", userId)
			.single();

		const briefAnalysis = normalizeProjectBriefAnalysis(
			projectData?.brief_analysis,
		);
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);

		const { error: decomposeStatusError } = await this.fastify.supabase
			.from("projects")
			.update({ status: "decomposing", error_message: null })
			.eq("id", projectId)
			.eq("user_id", userId);
		if (decomposeStatusError) throw new Error(decomposeStatusError.message);

		await enqueueProjectGeneration({
			projectId,
			userId,
			phase: "decompose",
			decomposeParams: {
				prompt: payload.prompt,
				template: payload.template,
				sceneCount: payload.sceneCount,
				targetDurationSeconds: payload.targetDurationSeconds,
				sceneBriefs: payload.sceneBriefs,
				language: payload.language,
				tone: payload.tone,
				visualStyle,
				audioMode: this.resolveAudioMode(
					visualStyle,
					payload.audioMode,
					briefAnalysis,
				),
				keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
					visualStyle,
					payload.keepSourceAudioWhenAvailable,
					briefAnalysis,
				),
				subtitleEnabled: payload.subtitleEnabled ?? true,
				ambienceTrackId: payload.ambienceTrackId ?? null,
			},
		});
	}

	async generateStoryboard(payload: GenerateStoryboardBody): Promise<{
		scenes: StoryboardSceneBrief[];
		traceGroupId: string;
		videoTitle: string | null;
		socialHashtags: string[];
		youtubeDescription: string | null;
	}> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const character: VideoCharacter = "none";
		const traceGroupId = randomUUID();
		const result = await generateStoryboardPrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			language: payload.language as ProjectLanguage,
			character,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: this.resolveAudioMode(
				visualStyle,
				payload.audioMode,
				payload.briefAnalysis,
			) as VideoAudioMode,
			keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
				visualStyle,
				payload.keepSourceAudioWhenAvailable,
				payload.briefAnalysis,
			),
			subtitleEnabled: payload.subtitleEnabled ?? true,
			ambienceTrackId: payload.ambienceTrackId ?? null,
			briefAnalysis: payload.briefAnalysis ?? null,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId,
			onTextGenerationLog: (entry) => this.logTextGeneration(undefined, entry),
		});
		return {
			scenes: result.scenes,
			traceGroupId: result.traceGroupId,
			videoTitle: result.videoTitle,
			socialHashtags: result.socialHashtags,
			youtubeDescription: result.youtubeDescription,
		};
	}

	async createDraft(
		userId: string,
		payload: CreateProjectDraftBody,
	): Promise<Project> {
		const visualStyle = this.getNormalizedVisualStyle(
			payload.visualStyle ?? "none",
		);
		const language = payload.language;

		const { data, error } = await this.fastify.supabase
			.from("projects")
			.insert({
				user_id: userId,
				title: this.buildProjectTitle(payload.prompt),
				prompt: payload.prompt,
				social_hashtags: [],
				template: "cinema" as VideoTemplate,
				character: "none",
				language,
				output_languages: [language],
				voice_gender: "male",
				last_visited_step: 1,
				scene_count: 1,
				target_duration_seconds: payload.targetDurationSeconds ?? 30,
				visual_style: visualStyle,
				brief_analysis: null,
				audio_mode: "narration",
				keep_source_audio_when_available: false,
				subtitle_enabled: true,
				ambience_track_id: null,
				custom_ambience_track_id: null,
				tone: "serious",
				status: "setup_draft",
				has_draft_changes: false,
				dirty_from_step: null,
				casting: [],
				continuity: null,
				storyboard_scenes: [],
				scenes: [],
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const project = this.mapProjectRecord(data as Record<string, unknown>);
		return {
			...project,
			hasDraftChanges: false,
			dirtyFromStep: null,
			finalVideoVersions: [],
			publications: [],
			scenes: [],
		};
	}

	async generateAndCreateStoryboardDraft(
		userId: string,
		payload: GenerateStoryboardBody,
	): Promise<Project> {
		const {
			scenes,
			traceGroupId,
			videoTitle,
			socialHashtags,
			youtubeDescription,
		} = await this.generateStoryboard(payload);
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		if (this.isStreetInterview(visualStyle, payload.briefAnalysis)) {
			const result = await this.decompose(
				{
					...payload,
					sceneBriefs: scenes,
					visualStyle,
					audioMode: this.resolveAudioMode(
						visualStyle,
						payload.audioMode,
						payload.briefAnalysis,
					),
					keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
						visualStyle,
						payload.keepSourceAudioWhenAvailable,
						payload.briefAnalysis,
					),
					outputLanguages: this.resolveProjectOutputLanguages(
						visualStyle,
						payload.outputLanguages,
						payload.language,
						payload.briefAnalysis,
					),
				},
				userId,
			);

			return this.create(userId, {
				...payload,
				visualStyle,
				audioMode: this.resolveAudioMode(
					visualStyle,
					payload.audioMode,
					payload.briefAnalysis,
				),
				keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
					visualStyle,
					payload.keepSourceAudioWhenAvailable,
					payload.briefAnalysis,
				),
				outputLanguages: this.resolveProjectOutputLanguages(
					visualStyle,
					payload.outputLanguages,
					payload.language,
					payload.briefAnalysis,
				),
				decomposeTraceGroupId: result.traceGroupId,
				socialHashtags,
				youtubeDescription,
				scenes: result.scenes,
			});
		}
		return this.createStoryboardDraft(userId, {
			...payload,
			storyboardScenes: scenes,
			decomposeTraceGroupId: traceGroupId,
			videoTitle: videoTitle ?? undefined,
			socialHashtags,
			youtubeDescription: youtubeDescription ?? undefined,
		});
	}

	async enqueueStoryboardGeneration(id: string, userId: string): Promise<void> {
		await this.assertOwnedProject(id, userId);
		const { error: storyboardStatusError } = await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_storyboard", error_message: null })
			.eq("id", id)
			.eq("user_id", userId);
		if (storyboardStatusError) throw new Error(storyboardStatusError.message);

		await enqueueProjectGeneration({
			projectId: id,
			userId,
			phase: "storyboard",
		});
	}

	async generateStoryboardForProject(
		id: string,
		userId: string,
	): Promise<void> {
		const { data: projectData } = await this.fastify.supabase
			.from("projects")
			.select(
				"id, prompt, template, language, output_languages, tone, visual_style, audio_mode, voice_gender, keep_source_audio_when_available, target_duration_seconds, subtitle_enabled, ambience_track_id, custom_ambience_track_id, brief_analysis",
			)
			.eq("id", id)
			.single();

		if (!projectData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const visualStyle = this.getNormalizedVisualStyle(projectData.visual_style);
		let briefAnalysis = normalizeProjectBriefAnalysis(
			projectData.brief_analysis,
		);

		const provider = (this.fastify.config.TEXT_PROVIDER ||
			this.fastify.config.DECOMPOSE_PROVIDER ||
			"openai") as TextGenerationProvider;

		const baseStoryboardParams = {
			prompt: projectData.prompt,
			template: projectData.template as VideoTemplate,
			targetDurationSeconds:
				(projectData.target_duration_seconds as
					| TargetDurationOption
					| null
					| undefined) ?? undefined,
			language: projectData.language as ProjectLanguage,
			character: "none" as const,
			tone: projectData.tone as VideoTone,
			visualStyle,
			subtitleEnabled: Boolean(projectData.subtitle_enabled),
			ambienceTrackId: projectData.ambience_track_id ?? null,
			customAmbienceTrackId: projectData.custom_ambience_track_id ?? null,
			provider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			anthropicApiKey: this.fastify.config.ANTHROPIC_API_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			onTextGenerationLog: (
				entry: import("../../ai/project/decomposePrompt").TextGenerationLogEntry,
			) => this.logTextGeneration(id, entry),
		};

		let scenes: import("@framly/shared").StoryboardSceneBrief[];
		let traceGroupId: string;
		let videoTitle: string | null;
		let socialHashtags: string[];
		let youtubeDescription: string | null;

		if (!briefAnalysis) {
			// Brief analysis first — ensures format-specific storyboard rules are correctly
			// applied without heuristics. The storyboard call below then receives the full
			// format context (vlog, street_interview, pov, etc.) before generating scenes.
			const analysisResult = await analyzeProjectBrief({
				prompt: baseStoryboardParams.prompt,
				language: baseStoryboardParams.language as ProjectLanguage,
				provider,
				openaiApiKey: this.fastify.config.OPENAI_API_KEY,
				falApiKey: this.fastify.config.FAL_KEY,
				anthropicApiKey: this.fastify.config.ANTHROPIC_API_KEY,
				fakeData: this.fastify.config.FAKE_DATA,
				traceGroupId: randomUUID(),
				onTextGenerationLog: (entry) => this.logTextGeneration(id, entry),
			});
			if (analysisResult.isVideoBrief) {
				briefAnalysis = analysisResult.analysis;
				await this.fastify.supabase
					.from("projects")
					.update({ brief_analysis: briefAnalysis })
					.eq("id", id);
			}
		}
		const payload: GenerateStoryboardBody = {
			...baseStoryboardParams,
			outputLanguages: this.resolveProjectOutputLanguages(
				visualStyle,
				(projectData.output_languages as ProjectOutputLanguage[] | null) ??
					undefined,
				projectData.language as ProjectLanguage,
				briefAnalysis,
			),
			audioMode: this.resolveAudioMode(
				visualStyle,
				projectData.audio_mode as VideoAudioMode,
				briefAnalysis,
			),
			voiceGender: this.resolveVoiceGender(
				projectData.voice_gender as ProjectVoiceGender,
			),
			keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
				visualStyle,
				projectData.keep_source_audio_when_available ?? false,
				briefAnalysis,
			),
			briefAnalysis,
		};
		({ scenes, traceGroupId, videoTitle, socialHashtags, youtubeDescription } =
			await this.generateStoryboard(payload));

		await this.ensureProjectCreditConsumed(userId, id);

		// Build resolved config using the final briefAnalysis (either cached or just inferred).
		const resolvedOutputLanguages = this.resolveProjectOutputLanguages(
			visualStyle,
			(projectData.output_languages as ProjectOutputLanguage[] | null) ??
				undefined,
			projectData.language as ProjectLanguage,
			briefAnalysis,
		);
		const resolvedAudioMode = this.resolveAudioMode(
			visualStyle,
			projectData.audio_mode as VideoAudioMode,
			briefAnalysis,
		);
		const resolvedVoiceGender = this.resolveVoiceGender(
			projectData.voice_gender as ProjectVoiceGender,
		);
		const resolvedKeepSourceAudio = this.resolveKeepSourceAudio(
			visualStyle,
			projectData.keep_source_audio_when_available ?? false,
			briefAnalysis,
		);

		if (this.isStreetInterview(visualStyle, briefAnalysis)) {
			const result = await this.decompose(
				{
					...baseStoryboardParams,
					outputLanguages: resolvedOutputLanguages,
					audioMode: resolvedAudioMode,
					voiceGender: resolvedVoiceGender,
					keepSourceAudioWhenAvailable: resolvedKeepSourceAudio,
					briefAnalysis,
					projectId: id,
					sceneBriefs: scenes,
				},
				userId,
			);

			await this.rebuild(id, userId, {
				prompt: projectData.prompt,
				template: projectData.template as VideoTemplate,
				language: projectData.language as ProjectLanguage,
				outputLanguages: resolvedOutputLanguages,
				character: "none",
				tone: projectData.tone as VideoTone,
				visualStyle,
				audioMode: resolvedAudioMode,
				voiceGender: resolvedVoiceGender,
				keepSourceAudioWhenAvailable: resolvedKeepSourceAudio,
				targetDurationSeconds: baseStoryboardParams.targetDurationSeconds,
				subtitleEnabled: baseStoryboardParams.subtitleEnabled,
				ambienceTrackId: baseStoryboardParams.ambienceTrackId,
				customAmbienceTrackId: baseStoryboardParams.customAmbienceTrackId,
				socialHashtags,
				youtubeDescription,
				decomposeTraceGroupId: traceGroupId,
				briefAnalysis,
				scenes: result.scenes,
			});
			return;
		}

		const createStoryboardPayload: CreateStoryboardProjectBody = {
			prompt: projectData.prompt,
			template: projectData.template as VideoTemplate,
			language: projectData.language as ProjectLanguage,
			outputLanguages: resolvedOutputLanguages,
			character: "none",
			tone: projectData.tone as VideoTone,
			visualStyle,
			briefAnalysis,
			audioMode: resolvedAudioMode,
			voiceGender: resolvedVoiceGender,
			keepSourceAudioWhenAvailable: resolvedKeepSourceAudio,
			targetDurationSeconds: baseStoryboardParams.targetDurationSeconds,
			subtitleEnabled: baseStoryboardParams.subtitleEnabled,
			ambienceTrackId: baseStoryboardParams.ambienceTrackId,
			customAmbienceTrackId: baseStoryboardParams.customAmbienceTrackId,
			decomposeTraceGroupId: traceGroupId,
			storyboardScenes: scenes,
			videoTitle: videoTitle ?? undefined,
			socialHashtags,
			youtubeDescription: youtubeDescription ?? undefined,
		};

		const normalizedStoryboardScenes = this.normalizeStoryboardScenes(
			createStoryboardPayload.storyboardScenes,
		);
		const ambienceSelection = await this.resolveAmbienceSelection(userId, {
			ambienceTrackId: createStoryboardPayload.ambienceTrackId,
			customAmbienceTrackId: createStoryboardPayload.customAmbienceTrackId,
		});
		const bible = await generateProjectBible({
			prompt: createStoryboardPayload.prompt,
			storyboardScenes: normalizedStoryboardScenes,
			language: createStoryboardPayload.language as ProjectLanguage,
			template: createStoryboardPayload.template as VideoTemplate,
			tone: createStoryboardPayload.tone as VideoTone,
			visualStyle,
			character: "none",
			briefAnalysis,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId,
			onTextGenerationLog: (entry) => this.logTextGeneration(id, entry),
		});

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				title:
					createStoryboardPayload.videoTitle ||
					this.buildProjectTitle(createStoryboardPayload.prompt),
				prompt: createStoryboardPayload.prompt,
				social_hashtags: normalizeSocialHashtags(
					createStoryboardPayload.socialHashtags,
				),
				youtube_description: normalizeYoutubeDescription(
					createStoryboardPayload.youtubeDescription,
				),
				template: createStoryboardPayload.template,
				language: createStoryboardPayload.language,
				output_languages: this.resolveProjectOutputLanguages(
					visualStyle,
					createStoryboardPayload.outputLanguages,
					createStoryboardPayload.language,
					createStoryboardPayload.briefAnalysis,
				),
				voice_gender: this.resolveVoiceGender(
					createStoryboardPayload.voiceGender,
				),
				last_visited_step: 1,
				scene_count: bible.storyboardScenes.length,
				target_duration_seconds:
					createStoryboardPayload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: this.resolveAudioMode(
					visualStyle,
					createStoryboardPayload.audioMode,
					createStoryboardPayload.briefAnalysis,
				),
				keep_source_audio_when_available: this.resolveKeepSourceAudio(
					visualStyle,
					createStoryboardPayload.keepSourceAudioWhenAvailable,
					createStoryboardPayload.briefAnalysis,
				),
				subtitle_enabled: createStoryboardPayload.subtitleEnabled ?? true,
				ambience_track_id: ambienceSelection.ambienceTrackId,
				custom_ambience_track_id: ambienceSelection.customAmbienceTrackId,
				tone: createStoryboardPayload.tone,
				status: "storyboard_ready",
				has_draft_changes: false,
				dirty_from_step: null,
				casting: bible.casting,
				continuity: bible.continuity,
				storyboard_scenes: bible.storyboardScenes,
				scenes: [],
				error_message: null,
				final_video_url: null,
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);

		if (traceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: id,
				traceGroupId,
			});
		}
	}

	async createStoryboardDraft(
		userId: string,
		payload: CreateStoryboardProjectBody,
	): Promise<Project> {
		const ambienceSelection = await this.resolveAmbienceSelection(userId, {
			ambienceTrackId: payload.ambienceTrackId,
			customAmbienceTrackId: payload.customAmbienceTrackId,
		});
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const character: VideoCharacter = "none";
		const normalizedStoryboardScenes = this.normalizeStoryboardScenes(
			payload.storyboardScenes,
		);
		const bible = await generateProjectBible({
			prompt: payload.prompt,
			storyboardScenes: normalizedStoryboardScenes,
			language: payload.language as ProjectLanguage,
			template: payload.template as VideoTemplate,
			tone: payload.tone as VideoTone,
			visualStyle,
			character,
			briefAnalysis: payload.briefAnalysis,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
			onTextGenerationLog: (entry) => this.logTextGeneration(undefined, entry),
		});
		const storyboardScenes = bible.storyboardScenes;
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
				title: payload.videoTitle || this.buildProjectTitle(payload.prompt),
				prompt: payload.prompt,
				social_hashtags: normalizeSocialHashtags(payload.socialHashtags),
				youtube_description: normalizeYoutubeDescription(
					payload.youtubeDescription,
				),
				template: payload.template,
				character,
				language: payload.language,
				output_languages: this.resolveProjectOutputLanguages(
					visualStyle,
					payload.outputLanguages,
					payload.language,
					payload.briefAnalysis,
				),
				voice_gender: this.resolveVoiceGender(payload.voiceGender),
				last_visited_step: 1,
				scene_count: storyboardScenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: this.resolveAudioMode(
					visualStyle,
					payload.audioMode,
					payload.briefAnalysis,
				),
				keep_source_audio_when_available: this.resolveKeepSourceAudio(
					visualStyle,
					payload.keepSourceAudioWhenAvailable,
					payload.briefAnalysis,
				),
				subtitle_enabled: payload.subtitleEnabled ?? true,
				ambience_track_id: ambienceSelection.ambienceTrackId,
				custom_ambience_track_id: ambienceSelection.customAmbienceTrackId,
				tone: payload.tone,
				status: "storyboard_ready",
				has_draft_changes: false,
				dirty_from_step: null,
				casting: bible.casting,
				continuity: bible.continuity,
				storyboard_scenes: storyboardScenes,
				scenes: [],
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const project = this.mapProjectRecord(data as Record<string, unknown>);

		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: project.id,
			},
		);

		if (consumeError) {
			const creditWasConsumed = await this.wasCreditConsumedForVideo(
				userId,
				project.id,
			);

			if (!creditWasConsumed) {
				await this.fastify.supabase
					.from("projects")
					.delete()
					.eq("id", project.id);
			}

			throw new Error(consumeError.message);
		}

		if (payload.decomposeTraceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: project.id,
				traceGroupId: payload.decomposeTraceGroupId,
			});
		}

		return {
			...project,
			storyboardScenes,
			casting: bible.casting,
			continuity: bible.continuity,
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
			.select(
				"status, scenes, target_duration_seconds, dirty_from_step, has_draft_changes, audio_mode",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const normalizedStoryboard =
			this.normalizeStoryboardScenes(storyboardScenes);
		const persistedScenes = normalizeScenes(project.scenes);
		const hasMaterializedScenes = persistedScenes.length > 0;
		const nextStatus =
			project.status === "storyboard_ready" || !hasMaterializedScenes
				? "storyboard_ready"
				: project.status;
		const storyboardById = new Map(
			normalizedStoryboard
				.filter(
					(
						scene,
					): scene is (typeof normalizedStoryboard)[number] & { id: string } =>
						typeof scene.id === "string" && scene.id.length > 0,
				)
				.map((scene) => [scene.id, scene]),
		);
		const hasNarration = (project.audio_mode ?? "narration") !== "none";
		let storyboardDurationChanged = false;
		const syncedScenes = persistedScenes.map((scene, index) => {
			const matchingStoryboardScene =
				(scene.storyboardSceneId
					? storyboardById.get(scene.storyboardSceneId)
					: null) ?? normalizedStoryboard[index];

			if (
				!matchingStoryboardScene ||
				matchingStoryboardScene.duration === scene.duration
			) {
				return scene;
			}

			storyboardDurationChanged = true;

			return {
				...scene,
				duration: matchingStoryboardScene.duration,
				audioStale: hasNarration
					? Boolean(scene.audioUrl) || Boolean(scene.audioStale)
					: (scene.audioStale ?? false),
				videoStale: Boolean(scene.videoUrl) || Boolean(scene.videoStale),
				errorMessage: null,
			};
		});

		const updatePayload: Record<string, unknown> = {
			storyboard_scenes: normalizedStoryboard,
			scene_count: normalizedStoryboard.length,
			status: nextStatus,
		};
		if (nextStatus === "storyboard_ready") {
			updatePayload.last_visited_step = 1;
		}
		if (storyboardDurationChanged) {
			updatePayload.scenes = syncedScenes;
			updatePayload.has_draft_changes = true;
			updatePayload.dirty_from_step = this.mergeDirtyStep(
				(project.dirty_from_step ?? null) as ProjectDirtyStep | null,
				hasNarration ? 1 : 3,
			);
			updatePayload.error_message = null;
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
		scenes: { id: string; narration: string; duration: SceneDurationOption }[],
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
			.select("tone, language, voice_gender")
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
						voiceGender: this.resolveVoiceGender(videoData.voice_gender),
						projectId: videoId,
						sceneId: scene.id,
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
				"status, user_id, prompt, template, character, visual_style, audio_mode, scenes, dirty_from_step, casting, continuity, language, brief_analysis",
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
		const casting = Array.isArray(video.casting)
			? video.casting
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile =>
						Boolean(profile),
					)
			: [];
		const continuity = this.normalizeContinuityBible(video.continuity);
		const briefAnalysis = normalizeProjectBriefAnalysis(video.brief_analysis);
		const previousScenesById = new Map(
			previousScenes.map((scene) => [scene.id, scene]),
		);
		let dirtyFromStep = (video.dirty_from_step ??
			null) as ProjectDirtyStep | null;
		let hasDraftChanges = false;
		const hasNarration = (video.audio_mode ?? "narration") !== "none";
		if (previousScenes.length !== scenes.length) {
			hasDraftChanges = true;
			dirtyFromStep = this.mergeDirtyStep(dirtyFromStep, 1);
		}
		const finalizedPromptPackages = finalizeScenePromptPackages(scenes, {
			template: video.template,
			character: "none",
			casting,
			continuity,
			visualStyle: video.visual_style,
			language: video.language ?? "fr",
			briefAnalysis,
			sourcePrompt: video.prompt,
		});

		const updatedScenes: VideoScene[] = scenes.map((s, index) => {
			const previousScene = previousScenesById.get(s.id);
			const resolvedImagePrompt =
				finalizedPromptPackages[index]?.imagePrompt ?? s.imagePrompt;
			const resolvedVideoPrompt =
				finalizedPromptPackages[index]?.videoPrompt ?? s.videoPrompt;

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
					imageSource: null,
					videoSource: null,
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
			const orderChanged = previousScene.order !== s.order;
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
			if (orderChanged) {
				hasDraftChanges = true;
				dirtyFromStep = 4;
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
				audioStale,
				imageStale,
				videoStale,
				status:
					previousScene.status === "error" && !previousScene.videoUrl
						? "pending"
						: previousScene.status,
				errorMessage:
					orderChanged ||
					narrationChanged ||
					imagePromptChanged ||
					videoPromptChanged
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

	async create(userId: string, payload: CreateProjectBody): Promise<Project> {
		const ambienceSelection = await this.resolveAmbienceSelection(userId, {
			ambienceTrackId: payload.ambienceTrackId,
			customAmbienceTrackId: payload.customAmbienceTrackId,
		});
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const character: VideoCharacter = "none";
		const initialStoryboardScenes = this.normalizeStoryboardScenes(
			payload.scenes.map((scene, index) => ({
				id: scene.storyboardSceneId ?? scene.id,
				order: index + 1,
				duration: scene.duration,
				brief: scene.narration,
				characterIds: scene.characterIds,
			})),
		);
		const bible = await generateProjectBible({
			prompt: payload.prompt,
			storyboardScenes: initialStoryboardScenes,
			language: payload.language as ProjectLanguage,
			template: payload.template as VideoTemplate,
			tone: payload.tone as VideoTone,
			visualStyle,
			character,
			briefAnalysis: payload.briefAnalysis,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
			onTextGenerationLog: (entry) => this.logTextGeneration(undefined, entry),
		});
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

		const finalizedPromptPackages = finalizeScenePromptPackages(
			payload.scenes,
			{
				template: payload.template,
				character,
				casting: bible.casting,
				continuity: bible.continuity,
				visualStyle,
				language: payload.language,
				briefAnalysis: payload.briefAnalysis,
				sourcePrompt: payload.prompt,
			},
		);

		const scenes: VideoScene[] = payload.scenes.map((s, index) => ({
			...s,
			imagePrompt: finalizedPromptPackages[index]?.imagePrompt ?? s.imagePrompt,
			videoPrompt: finalizedPromptPackages[index]?.videoPrompt ?? s.videoPrompt,
			imageUrl: null,
			videoUrl: null,
			audioUrl: s.audioUrl ?? null,
			audioDurationSeconds: s.audioDurationSeconds ?? null,
			narrationFitStatus: s.narrationFitStatus ?? null,
			narrationFitAttempts: s.narrationFitAttempts ?? null,
			imageSource: null,
			videoSource: null,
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
				social_hashtags: normalizeSocialHashtags(payload.socialHashtags),
				youtube_description: normalizeYoutubeDescription(
					payload.youtubeDescription,
				),
				template: payload.template,
				character,
				language: payload.language,
				output_languages: this.resolveProjectOutputLanguages(
					visualStyle,
					payload.outputLanguages,
					payload.language,
					payload.briefAnalysis,
				),
				voice_gender: this.resolveVoiceGender(payload.voiceGender),
				last_visited_step: 1,
				scene_count: payload.scenes.length,
				target_duration_seconds: payload.targetDurationSeconds ?? null,
				visual_style: visualStyle,
				audio_mode: this.resolveAudioMode(
					visualStyle,
					payload.audioMode,
					payload.briefAnalysis,
				),
				keep_source_audio_when_available: this.resolveKeepSourceAudio(
					visualStyle,
					payload.keepSourceAudioWhenAvailable,
					payload.briefAnalysis,
				),
				subtitle_enabled: payload.subtitleEnabled ?? true,
				ambience_track_id: ambienceSelection.ambienceTrackId,
				custom_ambience_track_id: ambienceSelection.customAmbienceTrackId,
				tone: payload.tone,
				status: "pending",
				has_draft_changes: false,
				dirty_from_step: null,
				casting: bible.casting,
				continuity: bible.continuity,
				storyboard_scenes: bible.storyboardScenes,
				scenes,
			})
			.select("*")
			.single();

		if (error) throw new Error(error.message);

		const project = this.mapProjectRecord(data as Record<string, unknown>);
		const { error: consumeError } = await this.fastify.supabase.rpc(
			"consume_credit",
			{
				p_user_id: userId,
				p_video_id: project.id,
			},
		);

		if (consumeError) {
			const creditWasConsumed = await this.wasCreditConsumedForVideo(
				userId,
				project.id,
			);

			if (!creditWasConsumed) {
				await this.fastify.supabase
					.from("projects")
					.delete()
					.eq("id", project.id);
			}

			throw new Error(consumeError.message);
		}

		if (payload.decomposeTraceGroupId) {
			await attachProjectAiCallsToProject(this.fastify, {
				projectId: project.id,
				traceGroupId: payload.decomposeTraceGroupId,
			});
		}

		return {
			...project,
			hasDraftChanges: false,
			dirtyFromStep: null,
			finalVideoVersions: [],
			publications: [],
			scenes,
		};
	}

	async rebuild(
		id: string,
		userId: string,
		payload: CreateProjectBody,
	): Promise<void> {
		const ambienceSelection = await this.resolveAmbienceSelection(userId, {
			ambienceTrackId: payload.ambienceTrackId,
			customAmbienceTrackId: payload.customAmbienceTrackId,
		});
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const character: VideoCharacter = "none";
		const initialStoryboardScenes = this.normalizeStoryboardScenes(
			payload.scenes.map((scene, index) => ({
				id: scene.storyboardSceneId ?? scene.id,
				order: index + 1,
				duration: scene.duration,
				brief: scene.narration,
				characterIds: scene.characterIds,
			})),
		);
		const bible = await generateProjectBible({
			prompt: payload.prompt,
			storyboardScenes: initialStoryboardScenes,
			language: payload.language as ProjectLanguage,
			template: payload.template as VideoTemplate,
			tone: payload.tone as VideoTone,
			visualStyle,
			character,
			briefAnalysis: payload.briefAnalysis,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			fakeData: this.fastify.config.FAKE_DATA,
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
			onTextGenerationLog: (entry) => this.logTextGeneration(id, entry),
		});
		const { data: video } = await this.fastify.supabase
			.from("projects")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const finalizedPromptPackages = finalizeScenePromptPackages(
			payload.scenes,
			{
				template: payload.template,
				character,
				casting: bible.casting,
				continuity: bible.continuity,
				visualStyle,
				language: payload.language,
				briefAnalysis: payload.briefAnalysis,
				sourcePrompt: payload.prompt,
			},
		);

		const scenes: VideoScene[] = payload.scenes.map((scene, index) => ({
			...scene,
			imagePrompt:
				finalizedPromptPackages[index]?.imagePrompt ?? scene.imagePrompt,
			videoPrompt:
				finalizedPromptPackages[index]?.videoPrompt ?? scene.videoPrompt,
			imageUrl: null,
			videoUrl: null,
			audioUrl: scene.audioUrl ?? null,
			audioDurationSeconds: scene.audioDurationSeconds ?? null,
			narrationFitStatus: scene.narrationFitStatus ?? null,
			narrationFitAttempts: scene.narrationFitAttempts ?? null,
			imageSource: null,
			videoSource: null,
			audioStale: false,
			imageStale: false,
			videoStale: false,
			status: "pending" as const,
			errorMessage: null,
		}));

		const updatePayload: Record<string, unknown> = {
			prompt: payload.prompt,
			template: payload.template,
			language: payload.language,
			output_languages: this.resolveProjectOutputLanguages(
				visualStyle,
				payload.outputLanguages,
				payload.language,
				payload.briefAnalysis,
			),
			voice_gender: this.resolveVoiceGender(payload.voiceGender),
			character,
			last_visited_step: 1,
			scene_count: payload.scenes.length,
			target_duration_seconds: payload.targetDurationSeconds ?? null,
			visual_style: visualStyle,
			audio_mode: this.resolveAudioMode(
				visualStyle,
				payload.audioMode,
				payload.briefAnalysis,
			),
			keep_source_audio_when_available: this.resolveKeepSourceAudio(
				visualStyle,
				payload.keepSourceAudioWhenAvailable,
				payload.briefAnalysis,
			),
			subtitle_enabled: payload.subtitleEnabled ?? true,
			ambience_track_id: ambienceSelection.ambienceTrackId,
			custom_ambience_track_id: ambienceSelection.customAmbienceTrackId,
			tone: payload.tone,
			scenes,
			storyboard_scenes: bible.storyboardScenes,
			casting: bible.casting,
			continuity: bible.continuity,
			status: "pending",
			has_draft_changes: false,
			dirty_from_step: null,
			error_message: null,
			final_video_url: null,
		};
		if (payload.socialHashtags) {
			updatePayload.social_hashtags = normalizeSocialHashtags(
				payload.socialHashtags,
			);
		}
		if (payload.youtubeDescription !== undefined) {
			updatePayload.youtube_description = normalizeYoutubeDescription(
				payload.youtubeDescription,
			);
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update(updatePayload)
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
		lastVisitedStep: UpdateProjectLastVisitedStepBody["lastVisitedStep"],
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
		isArchived: UpdateProjectArchiveBody["isArchived"],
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
		payload: UpdateProjectMetaBody,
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

	async updateSetup(
		id: string,
		userId: string,
		payload: UpdateProjectSetupBody,
	): Promise<void> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select(
				"id, status, language, visual_style, template, target_duration_seconds, output_languages, audio_mode, voice_gender, keep_source_audio_when_available, subtitle_enabled, ambience_track_id, custom_ambience_track_id, dirty_from_step, has_draft_changes, brief_analysis",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		if (
			project.status !== "setup_draft" &&
			!this.isVideoEditable(project.status)
		) {
			throw new ApiRouteError(
				API_ERROR_CODES.scenesLockedDuringGeneration,
				409,
			);
		}

		const visualStyle = this.getNormalizedVisualStyle(project.visual_style);
		const briefAnalysis = normalizeProjectBriefAnalysis(project.brief_analysis);
		const language = project.language as ProjectLanguage;
		const nextTemplate =
			payload.template ?? (project.template as VideoTemplate);
		const nextOutputLanguages = this.resolveProjectOutputLanguages(
			visualStyle,
			payload.outputLanguages ??
				(project.output_languages as ProjectOutputLanguage[] | null) ??
				undefined,
			language,
			briefAnalysis,
		);
		const nextAudioMode = this.resolveAudioMode(
			visualStyle,
			payload.audioMode ??
				(project.audio_mode as VideoAudioMode | null) ??
				undefined,
			briefAnalysis,
		);
		const nextVoiceGender = this.resolveVoiceGender(
			payload.voiceGender ??
				(project.voice_gender as ProjectVoiceGender | null),
		);
		const nextKeepSourceAudio = this.resolveKeepSourceAudio(
			visualStyle,
			payload.keepSourceAudioWhenAvailable ??
				project.keep_source_audio_when_available ??
				undefined,
			briefAnalysis,
		);
		const nextSubtitleEnabled =
			payload.subtitleEnabled ?? Boolean(project.subtitle_enabled);
		const nextAmbienceSelection = await this.resolveAmbienceSelection(userId, {
			ambienceTrackId:
				payload.ambienceTrackId !== undefined
					? payload.ambienceTrackId
					: (project.ambience_track_id ?? null),
			customAmbienceTrackId:
				payload.customAmbienceTrackId !== undefined
					? payload.customAmbienceTrackId
					: (project.custom_ambience_track_id ?? null),
		});

		const currentSettings = {
			template: project.template as VideoTemplate,
			targetDurationSeconds: project.target_duration_seconds as number | null,
			outputLanguages: this.resolveProjectOutputLanguages(
				visualStyle,
				(project.output_languages as ProjectOutputLanguage[] | null) ??
					undefined,
				language,
				briefAnalysis,
			),
			audioMode: this.resolveAudioMode(
				visualStyle,
				(project.audio_mode as VideoAudioMode | null) ?? undefined,
				briefAnalysis,
			),
			voiceGender: this.resolveVoiceGender(
				project.voice_gender as ProjectVoiceGender | null,
			),
			keepSourceAudioWhenAvailable: this.resolveKeepSourceAudio(
				visualStyle,
				project.keep_source_audio_when_available ?? undefined,
				briefAnalysis,
			),
			subtitleEnabled: Boolean(project.subtitle_enabled),
			ambienceTrackId: this.resolveAmbienceTrackId(
				project.ambience_track_id ?? null,
			),
			customAmbienceTrackId:
				typeof project.custom_ambience_track_id === "string"
					? project.custom_ambience_track_id
					: null,
		};
		const nextSettings = {
			template: nextTemplate,
			targetDurationSeconds: project.target_duration_seconds as number | null,
			outputLanguages: nextOutputLanguages,
			audioMode: nextAudioMode,
			voiceGender: nextVoiceGender,
			keepSourceAudioWhenAvailable: nextKeepSourceAudio,
			subtitleEnabled: nextSubtitleEnabled,
			ambienceTrackId: nextAmbienceSelection.ambienceTrackId,
			customAmbienceTrackId: nextAmbienceSelection.customAmbienceTrackId,
		};
		const impactStep = this.getSetupDirtyStepImpact({
			current: currentSettings,
			next: nextSettings,
		});
		const nextDirtyFromStep =
			project.status === "setup_draft" || !impactStep
				? null
				: this.mergeDirtyStep(
						(project.dirty_from_step ?? null) as ProjectDirtyStep | null,
						impactStep,
					);

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				template: nextTemplate,
				output_languages: nextOutputLanguages,
				audio_mode: nextAudioMode,
				voice_gender: nextVoiceGender,
				keep_source_audio_when_available: nextKeepSourceAudio,
				subtitle_enabled: nextSubtitleEnabled,
				ambience_track_id: nextAmbienceSelection.ambienceTrackId,
				custom_ambience_track_id: nextAmbienceSelection.customAmbienceTrackId,
				has_draft_changes:
					project.status === "setup_draft"
						? false
						: Boolean(nextDirtyFromStep) || Boolean(project.has_draft_changes),
				dirty_from_step: nextDirtyFromStep,
				updated_at: new Date().toISOString(),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async uploadCharacterReferenceImage(
		projectId: string,
		userId: string,
		characterId: string,
		file: {
			buffer: Buffer;
			fileName: string;
			mimeType: string;
			sizeBytes: number;
		},
	) {
		const character = await this.getOwnedProjectCharacter(
			projectId,
			userId,
			characterId,
		);
		void character;

		const existingCount =
			await this.projectCharacterReferenceService.countByProjectCharacter(
				projectId,
				userId,
				characterId,
			);
		if (existingCount >= 3) {
			throw new ApiRouteError(
				API_ERROR_CODES.projectCharacterReferenceLimitReached,
				409,
			);
		}

		return this.projectCharacterReferenceService.upload(
			userId,
			projectId,
			characterId,
			file,
		);
	}

	async deleteCharacterReferenceImage(
		projectId: string,
		userId: string,
		characterId: string,
		referenceImageId: string,
	): Promise<void> {
		await this.getOwnedProjectCharacter(projectId, userId, characterId);
		await this.projectCharacterReferenceService.delete(
			userId,
			projectId,
			characterId,
			referenceImageId,
		);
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
			.select(
				"status, user_id, audio_mode, visual_style, scenes, dirty_from_step, brief_analysis",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!video) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isImageGenerationEditable(video.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}
		const audioMode = video.audio_mode ?? "narration";
		const scenes = normalizeScenes(video.scenes);
		const briefAnalysis = normalizeProjectBriefAnalysis(video.brief_analysis);
		const isStreetInterviewProject = this.isStreetInterview(
			video.visual_style as VideoVisualStyle | null | undefined,
			briefAnalysis,
		);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];
		const anchorScene = scenes.find((scene) => scene.status !== "error");
		const effectiveValidSceneIds =
			isStreetInterviewProject && anchorScene
				? [anchorScene.id]
				: validSceneIds;
		const imageLocks = await this.getOpenSceneLocks(id, "images");
		const unlockedSceneIds = this.filterUnlockedSceneIds(
			effectiveValidSceneIds,
			imageLocks,
		);

		if (sceneIds && effectiveValidSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}
		if (
			sceneIds &&
			!isStreetInterviewProject &&
			unlockedSceneIds.length === 0
		) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}
		if (isStreetInterviewProject && imageLocks.allScenes) {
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

		await enqueueProjectGeneration({
			projectId: id,
			userId,
			phase: "images",
			sceneIds: isStreetInterviewProject
				? undefined
				: unlockedSceneIds.length > 0
					? unlockedSceneIds
					: undefined,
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

		await enqueueProjectGeneration({
			projectId: id,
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

		if (!this.isVideoGenerationEditable(video.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(video.scenes);
		const validSceneIds =
			sceneIds?.filter((sceneId) =>
				scenes.some((scene) => scene.id === sceneId),
			) ?? [];
		const videoLocks = await this.getOpenSceneLocks(id, "videos");
		const unlockedSceneIds = this.filterUnlockedSceneIds(
			validSceneIds,
			videoLocks,
		);
		const allScenesHaveImages =
			scenes.length > 0 &&
			scenes.every(
				(s) => (s.imageUrl && !s.imageStale) || s.status === "error",
			);
		const allTargetScenesHaveImages =
			(unlockedSceneIds.length > 0 ? unlockedSceneIds : validSceneIds).length >
				0 &&
			(unlockedSceneIds.length > 0 ? unlockedSceneIds : validSceneIds).every(
				(sceneId) =>
					scenes.some(
						(scene) =>
							scene.id === sceneId && !!scene.imageUrl && !scene.imageStale,
					),
			);

		if (sceneIds && validSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}
		if (sceneIds && unlockedSceneIds.length === 0) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}

		if (
			(unlockedSceneIds.length > 0 ? unlockedSceneIds : validSceneIds).length >
			0
				? !allTargetScenesHaveImages
				: video.status !== "images_ready" && !allScenesHaveImages
		) {
			throw new ApiRouteError(API_ERROR_CODES.imagesNotReady, 409);
		}

		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_videos", error_message: null })
			.eq("id", id);

		await enqueueProjectGeneration({
			projectId: id,
			userId,
			phase: "videos",
			sceneIds: unlockedSceneIds.length > 0 ? unlockedSceneIds : undefined,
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
				"scenes, user_id, character, prompt, template, visual_style, status, dirty_from_step, casting, continuity, language, brief_analysis",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isImageGenerationEditable(videoData.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(videoData.scenes);
		const casting = Array.isArray(videoData.casting)
			? videoData.casting
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile =>
						Boolean(profile),
					)
			: [];
		const continuity = this.normalizeContinuityBible(videoData.continuity);
		const briefAnalysis = normalizeProjectBriefAnalysis(
			videoData.brief_analysis,
		);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		const isStreetInterviewProject = this.isStreetInterview(
			videoData.visual_style as VideoVisualStyle | null | undefined,
			briefAnalysis,
		);
		const nextPromptPackage = finalizeScenePromptPackages(
			[
				{
					...scene,
					imagePrompt: imagePrompt ?? scene.imagePrompt,
				},
			],
			{
				character: "none",
				casting,
				continuity,
				sceneCharacterIds: scene.characterIds,
				template: videoData.template as VideoTemplate | undefined,
				visualStyle: videoData.visual_style ?? "none",
				language:
					(videoData.language as ProjectLanguage | null | undefined) ?? "fr",
				briefAnalysis,
				sourcePrompt:
					(videoData.prompt as string | null | undefined) ?? scene.narration,
			},
		)[0];
		const nextImagePrompt = nextPromptPackage?.imagePrompt ?? scene.imagePrompt;
		const imageLocks = await this.getOpenSceneLocks(id, "images");
		if (imageLocks.allScenes || imageLocks.sceneIds.has(scene.id)) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}
		const nextVideoPrompt = nextPromptPackage?.videoPrompt ?? scene.videoPrompt;
		if (isStreetInterviewProject) {
			for (let i = 0; i < scenes.length; i++) {
				const currentScene = scenes[i];
				if (!currentScene || currentScene.status === "error") continue;
				scenes[i] = {
					...currentScene,
					imagePrompt:
						i === sceneIndex ? nextImagePrompt : currentScene.imagePrompt,
					videoPrompt:
						i === sceneIndex ? nextVideoPrompt : currentScene.videoPrompt,
					imageSource:
						i === sceneIndex ? "generated" : currentScene.imageSource,
					imageStale: true,
					videoStale: true,
					status: i === sceneIndex ? "generating_image" : currentScene.status,
					errorMessage: null,
				};
			}
		} else {
			scenes[sceneIndex] = {
				...scene,
				imagePrompt: nextImagePrompt,
				videoPrompt: nextVideoPrompt,
				imageSource: "generated",
				imageStale: false,
				videoStale: true,
				status: "generating_image",
				errorMessage: null,
			};
		}
		await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(videoData.dirty_from_step ?? null) as ProjectDirtyStep | null,
					3,
				),
			})
			.eq("id", id);
		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_images" })
			.eq("id", id);

		await enqueueProjectGeneration({
			projectId: id,
			userId,
			phase: "images",
			sceneIds: isStreetInterviewProject ? undefined : [scene.id],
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
			.select(
				"scenes, user_id, prompt, visual_style, status, dirty_from_step, casting, continuity, language, brief_analysis",
			)
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!videoData) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoGenerationEditable(videoData.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(videoData.scenes);
		const casting = Array.isArray(videoData.casting)
			? videoData.casting
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile =>
						Boolean(profile),
					)
			: [];
		const continuity = this.normalizeContinuityBible(videoData.continuity);
		const briefAnalysis = normalizeProjectBriefAnalysis(
			videoData.brief_analysis,
		);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		if (!scene.imageUrl || scene.imageStale) {
			throw new ApiRouteError(API_ERROR_CODES.imageRequiredForVideo, 409);
		}
		const nextPromptPackage = finalizeScenePromptPackages(
			[
				{
					...scene,
					videoPrompt: videoPrompt ?? scene.videoPrompt,
				},
			],
			{
				casting,
				continuity,
				sceneCharacterIds: scene.characterIds,
				visualStyle: videoData.visual_style ?? "none",
				language:
					(videoData.language as ProjectLanguage | null | undefined) ?? "fr",
				briefAnalysis,
				sourcePrompt: videoData.prompt ?? null,
			},
		)[0];
		const nextVideoPrompt = nextPromptPackage?.videoPrompt ?? scene.videoPrompt;
		const videoLocks = await this.getOpenSceneLocks(id, "videos");
		if (videoLocks.allScenes || videoLocks.sceneIds.has(scene.id)) {
			throw new ApiRouteError(API_ERROR_CODES.noValidSceneToGenerate, 400);
		}

		scenes[sceneIndex] = {
			...scene,
			videoPrompt: nextVideoPrompt,
			videoSource: "generated",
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
					(videoData.dirty_from_step ?? null) as ProjectDirtyStep | null,
					4,
				),
			})
			.eq("id", id);
		await this.fastify.supabase
			.from("projects")
			.update({ status: "generating_videos" })
			.eq("id", id);

		await enqueueProjectGeneration({
			projectId: id,
			userId,
			phase: "videos",
			sceneIds: [scene.id],
		});
	}

	async uploadSceneImage(
		id: string,
		userId: string,
		sceneIndex: number,
		buffer: Buffer,
		contentType: string,
		fileName?: string,
	): Promise<void> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("scenes, status, dirty_from_step, visual_style, brief_analysis")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(project.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(project.scenes);
		const briefAnalysis = normalizeProjectBriefAnalysis(project.brief_analysis);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		const isStreetInterviewProject = this.isStreetInterview(
			project.visual_style as VideoVisualStyle | null | undefined,
			briefAnalysis,
		);

		const extension = this.getUploadExtension(contentType, fileName);
		const storagePath = `projects/${userId}/${id}/scenes/${scene.id}/image.${extension}`;
		const imageUrl = await this.uploadSceneAsset(
			storagePath,
			buffer,
			contentType,
		);

		if (isStreetInterviewProject) {
			for (let i = 0; i < scenes.length; i++) {
				const currentScene = scenes[i];
				if (!currentScene || currentScene.status === "error") continue;
				scenes[i] = {
					...currentScene,
					imageUrl,
					imageSource: "uploaded",
					imageStale: false,
					videoStale:
						Boolean(currentScene.videoUrl) || Boolean(currentScene.videoStale),
					status: currentScene.videoUrl ? currentScene.status : "done",
					errorMessage: null,
				};
			}
		} else {
			scenes[sceneIndex] = {
				...scene,
				imageUrl,
				imageSource: "uploaded",
				imageStale: false,
				videoStale: Boolean(scene.videoUrl) || Boolean(scene.videoStale),
				status: "done",
				errorMessage: null,
			};
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(project.dirty_from_step ?? null) as ProjectDirtyStep | null,
					3,
				),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async uploadSceneVideo(
		id: string,
		userId: string,
		sceneIndex: number,
		buffer: Buffer,
		contentType: string,
		fileName?: string,
	): Promise<void> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("scenes, status, dirty_from_step")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(project.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(project.scenes);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		if (!scene.imageUrl || scene.imageStale) {
			throw new ApiRouteError(API_ERROR_CODES.imageRequiredForVideo, 409);
		}

		const extension = this.getUploadExtension(contentType, fileName);
		const storagePath = `projects/${userId}/${id}/scenes/${scene.id}/video.${extension}`;
		const videoUrl = await this.uploadSceneAsset(
			storagePath,
			buffer,
			contentType,
		);

		scenes[sceneIndex] = {
			...scene,
			videoUrl,
			videoSource: "uploaded",
			videoStale: false,
			status: "done",
			errorMessage: null,
		};

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(project.dirty_from_step ?? null) as ProjectDirtyStep | null,
					4,
				),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
	}

	async usePreviousSceneLastFrame(
		id: string,
		userId: string,
		sceneIndex: number,
	): Promise<void> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("scenes, status, dirty_from_step, visual_style, brief_analysis")
			.eq("id", id)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}
		if (!this.isVideoEditable(project.status)) {
			throw new ApiRouteError(API_ERROR_CODES.invalidStatus, 409);
		}

		const scenes = normalizeScenes(project.scenes);
		const briefAnalysis = normalizeProjectBriefAnalysis(project.brief_analysis);
		const scene = scenes[sceneIndex];
		if (!scene) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}
		if (sceneIndex <= 0) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}

		const previousScene = scenes[sceneIndex - 1];
		if (!previousScene?.videoUrl) {
			throw new ApiRouteError(API_ERROR_CODES.sceneNotFound, 404);
		}

		const { buffer: videoBuffer } = await this.resolveSceneAssetBuffer(
			previousScene.videoUrl,
		);
		const frameBuffer = await this.extractLastVideoFrame(videoBuffer);
		const isStreetInterviewProject = this.isStreetInterview(
			project.visual_style as VideoVisualStyle | null | undefined,
			briefAnalysis,
		);
		const storagePath = `projects/${userId}/${id}/scenes/${scene.id}/image.png`;
		const imageUrl = await this.uploadSceneAsset(
			storagePath,
			frameBuffer,
			"image/png",
		);

		if (isStreetInterviewProject) {
			for (let i = 0; i < scenes.length; i++) {
				const currentScene = scenes[i];
				if (!currentScene || currentScene.status === "error") continue;
				scenes[i] = {
					...currentScene,
					imageUrl,
					imageSource: "uploaded",
					imageStale: false,
					videoStale:
						Boolean(currentScene.videoUrl) || Boolean(currentScene.videoStale),
					status: currentScene.videoUrl ? currentScene.status : "done",
					errorMessage: null,
				};
			}
		} else {
			scenes[sceneIndex] = {
				...scene,
				imageUrl,
				imageSource: "uploaded",
				imageStale: false,
				videoStale: Boolean(scene.videoUrl) || Boolean(scene.videoStale),
				status: "done",
				errorMessage: null,
			};
		}

		const { error } = await this.fastify.supabase
			.from("projects")
			.update({
				scenes,
				error_message: null,
				has_draft_changes: true,
				dirty_from_step: this.mergeDirtyStep(
					(project.dirty_from_step ?? null) as ProjectDirtyStep | null,
					3,
				),
			})
			.eq("id", id)
			.eq("user_id", userId);

		if (error) throw new Error(error.message);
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

		await enqueueProjectGeneration({
			projectId: id,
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

		await removeQueuedProjectJobs(id);
		await cancelOpenProjectJobs(
			this.fastify,
			id,
			phase as PersistedProjectJobPhase,
		);

		if (await hasActiveProjectJob(id)) {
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

		await this.projectCharacterReferenceService.clearProjectFolder(id, userId);

		const { error } = await this.fastify.supabase
			.from("projects")
			.delete()
			.eq("id", id);

		if (error) throw new Error(error.message);
	}

	private async getOwnedProjectCharacter(
		projectId: string,
		userId: string,
		characterId: string,
	): Promise<ProjectCharacterProfile> {
		const { data: project } = await this.fastify.supabase
			.from("projects")
			.select("id, casting")
			.eq("id", projectId)
			.eq("user_id", userId)
			.single();

		if (!project) {
			throw new ApiRouteError(API_ERROR_CODES.videoNotFound, 404);
		}

		const casting = Array.isArray(project.casting)
			? project.casting
					.map((entry) => normalizeCharacterProfile(entry))
					.filter((entry): entry is ProjectCharacterProfile => Boolean(entry))
			: [];
		const character = casting.find((entry) => entry.id === characterId);
		if (!character) {
			throw new ApiRouteError(API_ERROR_CODES.projectCharacterNotFound, 404);
		}
		return character;
	}
}
