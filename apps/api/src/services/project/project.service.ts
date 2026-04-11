import { randomUUID } from "node:crypto";
import type {
	CreateProjectPublicationBody,
	CreateStoryboardProjectBody,
	CreateProjectBody,
	DecomposedScene,
	DecomposeProjectBody,
	FinalVideoVersion,
	GenerateStoryboardBody,
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLocationProfile,
	ProjectSceneDirective,
	ProjectAiCall,
	ProjectPublication,
	PublicationPlatform,
	StoryboardSceneBrief,
	UpdateProjectPublicationBody,
	UpdateStoryboardProjectBody,
	UpdateProjectArchiveBody,
	UpdateProjectLastVisitedStepBody,
	UpdateProjectMetaBody,
	Project,
	VideoAudioMode,
	VideoCharacter,
	ProjectDirtyStep,
	ProjectLanguage,
	ProjectListItem,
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
} from "../../ai/project/decomposePrompt";
import {
	decomposePrompt,
	generateStoryboardPrompt,
} from "../../ai/project/decomposePrompt";
import { generateProjectBible } from "../../ai/project/projectBible";
import type { ImageGenerationProvider } from "../../ai/project/generateImage";
import { mapToCamel } from "../../utils/mapping";
import {
	cancelOpenProjectJobs,
	failOpenProjectJobs,
	listOpenProjectJobs,
	type PersistedProjectJobPhase,
} from "../jobs/projectJobStore";
import {
	enqueueProjectGeneration,
	getProjectQueueState,
	hasActiveProjectJob,
	removeQueuedProjectJobs,
} from "../jobs/projectQueue";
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

export class ProjectService {
	constructor(private fastify: FastifyInstance) {}

	private static readonly ORPHAN_JOB_GRACE_MS = 45_000;
	private static readonly QUEUED_JOB_GRACE_MS = 5 * 60_000;
	private static readonly ORPHAN_JOB_MESSAGE =
		"Le worker a perdu ce job. Relance la generation pour reprendre.";

	private getJobReferenceTime(
		job: Awaited<ReturnType<typeof listOpenProjectJobs>>[number],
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

	private async recoverOrphanedGeneration(project: Project): Promise<boolean> {
		const phase = inferGenerationPhase(project.status, project.scenes);
		if (!phase) return false;

		const queueState = await getProjectQueueState(project.id);
		if (queueState.hasActiveJob) {
			return false;
		}

		const openJobs = await listOpenProjectJobs(this.fastify, project.id);
		const phaseJobs = openJobs.filter((job) => job.phase === phase);
		const freshestTimestamp =
			phaseJobs.length > 0
				? Math.max(...phaseJobs.map((job) => this.getJobReferenceTime(job)))
				: new Date(project.updatedAt).getTime();

		if (Date.now() - freshestTimestamp < ProjectService.ORPHAN_JOB_GRACE_MS) {
			return false;
		}

		if (
			queueState.hasQueuedJob &&
			Date.now() - freshestTimestamp < ProjectService.QUEUED_JOB_GRACE_MS
		) {
			return false;
		}

		if (queueState.hasQueuedJob) {
			await removeQueuedProjectJobs(project.id);
		}

		if (phaseJobs.length > 0) {
			await failOpenProjectJobs(
				this.fastify,
				project.id,
				ProjectService.ORPHAN_JOB_MESSAGE,
				phase as PersistedProjectJobPhase,
			);
		}

		const nextState = buildInterruptedGenerationState(
			phase,
			project.scenes,
			ProjectService.ORPHAN_JOB_MESSAGE,
		);

		await this.fastify.supabase
			.from("projects")
			.update({
				status: nextState.status,
				error_message: nextState.errorMessage,
				scenes: nextState.scenes,
			})
			.eq("id", project.id);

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

	private normalizeCharacterProfile(
		profile: unknown,
	): ProjectCharacterProfile | null {
		if (!profile || typeof profile !== "object") return null;
		const value = profile as Record<string, unknown>;
		const label =
			typeof value.label === "string" ? value.label.trim().replace(/\s+/g, " ") : "";
		const role =
			typeof value.role === "string" ? value.role.trim().replace(/\s+/g, " ") : "";
		if (!label || !role) return null;

		const normalizeList = (input: unknown, max = 8) =>
			Array.isArray(input)
				? input
						.filter((item): item is string => typeof item === "string")
						.map((item) => item.trim().replace(/\s+/g, " "))
						.filter(Boolean)
						.slice(0, max)
				: [];

		return {
			id:
				typeof value.id === "string" && value.id.trim().length > 0
					? value.id
					: randomUUID(),
			label,
			role,
			ageApprox:
				typeof value.ageApprox === "string"
					? value.ageApprox.trim().replace(/\s+/g, " ")
					: null,
			presentation:
				typeof value.presentation === "string"
					? value.presentation.trim().replace(/\s+/g, " ")
					: null,
			physicalTraits: normalizeList(value.physicalTraits),
			wardrobe: normalizeList(value.wardrobe),
			relationshipNotes: normalizeList(value.relationshipNotes),
			mustKeep: normalizeList(value.mustKeep),
		};
	}

	private normalizeContinuityBible(
		input: unknown,
	): ProjectContinuityBible | null {
		if (!input || typeof input !== "object") return null;
		const value = input as Record<string, unknown>;
		const normalizeText = (field: unknown) =>
			typeof field === "string"
				? field.trim().replace(/\s+/g, " ") || null
				: null;
		const normalizeList = (field: unknown, max = 8) =>
			Array.isArray(field)
				? field
						.filter((item): item is string => typeof item === "string")
						.map((item) => item.trim().replace(/\s+/g, " "))
						.filter(Boolean)
						.slice(0, max)
				: [];
		const visualContinuityRules = Array.isArray(value.visualContinuityRules)
			? value.visualContinuityRules
					.filter((item): item is string => typeof item === "string")
					.map((item) => item.trim().replace(/\s+/g, " "))
					.filter(Boolean)
					.slice(0, 8)
			: [];
		const normalizeLocation = (item: unknown): ProjectLocationProfile | null => {
			if (!item || typeof item !== "object") return null;
			const location = item as Record<string, unknown>;
			const label = normalizeText(location.label);
			const id = normalizeText(location.id);
			if (!label || !id) return null;
			return {
				id,
				label,
				kind: normalizeText(location.kind),
				anchorDetails: normalizeList(location.anchorDetails),
				mustKeep: normalizeList(location.mustKeep),
			};
		};
		const normalizeDirective = (item: unknown): ProjectSceneDirective | null => {
			if (!item || typeof item !== "object") return null;
			const directive = item as Record<string, unknown>;
			const sceneOrder =
				typeof directive.sceneOrder === "number" &&
				Number.isInteger(directive.sceneOrder) &&
				directive.sceneOrder > 0
					? directive.sceneOrder
					: null;
			if (!sceneOrder) return null;
			return {
				storyboardSceneId: normalizeText(directive.storyboardSceneId),
				sceneOrder,
				locationId: normalizeText(directive.locationId),
				focusCharacterIds: normalizeList(directive.focusCharacterIds),
				composition: normalizeText(directive.composition),
				emotionalState: normalizeText(directive.emotionalState),
				relationshipDynamic: normalizeText(directive.relationshipDynamic),
				requiredContinuity: normalizeList(directive.requiredContinuity),
				environmentalCarryover: normalizeList(
					directive.environmentalCarryover,
				),
				excludedElements: normalizeList(directive.excludedElements),
			};
		};
		const visualMotifs = normalizeList(value.visualMotifs);
		const destructionProgression = normalizeList(value.destructionProgression);
		const lightingProgression = normalizeList(value.lightingProgression);
		const locations = Array.isArray(value.locations)
			? value.locations
					.map((item) => normalizeLocation(item))
					.filter((item): item is ProjectLocationProfile => Boolean(item))
			: [];
		const sceneDirectives = Array.isArray(value.sceneDirectives)
			? value.sceneDirectives
					.map((item) => normalizeDirective(item))
					.filter((item): item is ProjectSceneDirective => Boolean(item))
			: [];

		return {
			timeOfDay: normalizeText(value.timeOfDay),
			weather: normalizeText(value.weather),
			era: normalizeText(value.era),
			locationContext: normalizeText(value.locationContext),
			visualContinuityRules,
			visualMotifs,
			destructionProgression,
			lightingProgression,
			locations,
			sceneDirectives,
		};
	}

	private mapProjectRecord(data: Record<string, unknown>): Project {
		const mapped = mapToCamel<Record<string, unknown>>(data);
		const cast = Array.isArray(mapped.castBible)
			? mapped.castBible
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
			: [];
		const continuity = this.normalizeContinuityBible(mapped.continuityBible);

		return {
			...(mapped as unknown as Project),
			cast,
			continuity,
		};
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
				characterIds:
					scene.characterIds?.filter(Boolean).slice(0, 8) || undefined,
				userBeat: scene.userBeat?.trim().replace(/\s+/g, " ") || undefined,
				visualBeat:
					scene.visualBeat?.trim().replace(/\s+/g, " ") || undefined,
				reveal: scene.reveal?.trim().replace(/\s+/g, " ") || undefined,
				mustPreserve:
					scene.mustPreserve
						?.map((item) => item.trim().replace(/\s+/g, " "))
						.filter(Boolean)
						.slice(0, 8) || undefined,
				forbidden:
					scene.forbidden
						?.map((item) => item.trim().replace(/\s+/g, " "))
						.filter(Boolean)
						.slice(0, 8) || undefined,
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
			return {
				...project,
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
		const traceGroupId = randomUUID();
		let sceneBriefs = payload.sceneBriefs;
		let cast: ProjectCharacterProfile[] = [];
		let continuity: ProjectContinuityBible | null = null;
		if (payload.projectId) {
			await this.assertOwnedProject(payload.projectId, userId);
			const { data: projectData } = await this.fastify.supabase
				.from("projects")
				.select("cast_bible, continuity_bible, storyboard_scenes")
				.eq("id", payload.projectId)
				.eq("user_id", userId)
				.single();
			if (projectData) {
				cast = Array.isArray(projectData.cast_bible)
					? projectData.cast_bible
							.map((profile) => this.normalizeCharacterProfile(profile))
							.filter(
								(profile): profile is ProjectCharacterProfile => Boolean(profile),
							)
					: [];
				continuity = this.normalizeContinuityBible(
					projectData.continuity_bible,
				);
				if (!sceneBriefs?.length) {
					sceneBriefs = this.normalizeStoryboardScenes(
						(projectData.storyboard_scenes as StoryboardSceneBrief[] | null) ?? [],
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
				character: payload.character as VideoCharacter,
				provider: (this.fastify.config.TEXT_PROVIDER ||
					this.fastify.config.DECOMPOSE_PROVIDER ||
					"openai") as TextGenerationProvider,
				openaiApiKey: this.fastify.config.OPENAI_API_KEY,
				falApiKey: this.fastify.config.FAL_KEY,
				lowQuality: this.fastify.config.LOW_QUALITY === "true",
				traceGroupId,
			});
			sceneBriefs = bible.storyboardScenes;
			cast = bible.cast;
			continuity = bible.continuity;
			if (payload.projectId) {
				await this.fastify.supabase
					.from("projects")
					.update({
						storyboard_scenes: sceneBriefs,
						cast_bible: cast,
						continuity_bible: continuity,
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
			character: payload.character as VideoCharacter,
			tone: payload.tone as VideoTone,
			visualStyle,
			audioMode: (payload.audioMode ?? "narration") as VideoAudioMode,
			keepSourceAudioWhenAvailable:
				payload.keepSourceAudioWhenAvailable ?? false,
			subtitleEnabled: payload.subtitleEnabled ?? true,
			ambienceTrackId: payload.ambienceTrackId ?? null,
			cast,
			continuity,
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
	): Promise<{
		scenes: StoryboardSceneBrief[];
		traceGroupId: string;
		videoTitle: string | null;
	}> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
		const traceGroupId = randomUUID();
		const result = await generateStoryboardPrompt({
			prompt: payload.prompt,
			template: payload.template as VideoTemplate,
			sceneCount: payload.sceneCount,
			targetDurationSeconds: payload.targetDurationSeconds,
			language: payload.language as ProjectLanguage,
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
		return {
			scenes: result.scenes,
			traceGroupId: result.traceGroupId,
			videoTitle: result.videoTitle,
		};
	}

	async generateAndCreateStoryboardDraft(
		userId: string,
		payload: GenerateStoryboardBody,
	): Promise<Project> {
		const { scenes, traceGroupId, videoTitle } =
			await this.generateStoryboard(payload);
		return this.createStoryboardDraft(userId, {
			...payload,
			storyboardScenes: scenes,
			decomposeTraceGroupId: traceGroupId,
			videoTitle: videoTitle ?? undefined,
		});
	}

	async createStoryboardDraft(
		userId: string,
		payload: CreateStoryboardProjectBody,
	): Promise<Project> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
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
			character: payload.character as VideoCharacter,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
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
				cast_bible: bible.cast,
				continuity_bible: bible.continuity,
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
			cast: bible.cast,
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
				"status, user_id, prompt, template, character, visual_style, sub_category, audio_mode, scenes, dirty_from_step, cast_bible, continuity_bible",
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
		const cast = Array.isArray(video.cast_bible)
			? video.cast_bible
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
			: [];
		const continuity = this.normalizeContinuityBible(video.continuity_bible);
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
				cast,
				continuity,
				sceneCharacterIds: s.characterIds,
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				cast,
				continuity,
				sceneCharacterIds: s.characterIds,
				visualStyle: video.visual_style,
				sourcePrompt: video.prompt,
			}),
		}));
		const finalizedPromptPackages = finalizeScenePromptPackages(
			draftResolvedScenes,
			{
				template: video.template,
				character: video.character,
				cast,
				continuity,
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

	async create(userId: string, payload: CreateProjectBody): Promise<Project> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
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
			character: payload.character as VideoCharacter,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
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
				cast: bible.cast,
				continuity: bible.continuity,
				sceneCharacterIds: s.characterIds,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(s, {
				cast: bible.cast,
				continuity: bible.continuity,
				sceneCharacterIds: s.characterIds,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
		}));
		const finalizedPromptPackages = finalizeScenePromptPackages(
			draftResolvedScenes,
			{
				template: payload.template,
				character: payload.character,
				cast: bible.cast,
				continuity: bible.continuity,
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
				cast_bible: bible.cast,
				continuity_bible: bible.continuity,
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
			scenes: normalizeScenes(video.scenes),
		};
	}

	async rebuild(
		id: string,
		userId: string,
		payload: CreateProjectBody,
	): Promise<void> {
		const visualStyle = this.getNormalizedVisualStyle(payload.visualStyle);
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
			character: payload.character as VideoCharacter,
			provider: (this.fastify.config.TEXT_PROVIDER ||
				this.fastify.config.DECOMPOSE_PROVIDER ||
				"openai") as TextGenerationProvider,
			openaiApiKey: this.fastify.config.OPENAI_API_KEY,
			falApiKey: this.fastify.config.FAL_KEY,
			lowQuality: this.fastify.config.LOW_QUALITY === "true",
			traceGroupId: payload.decomposeTraceGroupId ?? randomUUID(),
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

		const scenes: VideoScene[] = payload.scenes.map((scene) => ({
			...scene,
			imagePrompt: resolveImagePrompt(scene, {
				template: payload.template,
				character: payload.character,
				cast: bible.cast,
				continuity: bible.continuity,
				sceneCharacterIds: scene.characterIds,
				visualStyle,
				sourcePrompt: payload.prompt,
			}),
			videoPrompt: resolveVideoPrompt(scene, {
				cast: bible.cast,
				continuity: bible.continuity,
				sceneCharacterIds: scene.characterIds,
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
				storyboard_scenes: bible.storyboardScenes,
				cast_bible: bible.cast,
				continuity_bible: bible.continuity,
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

		await enqueueProjectGeneration({
			projectId: id,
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

		await enqueueProjectGeneration({
			projectId: id,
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
				"scenes, user_id, character, prompt, template, visual_style, status, dirty_from_step, cast_bible, continuity_bible",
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
		const cast = Array.isArray(videoData.cast_bible)
			? videoData.cast_bible
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
			: [];
		const continuity = this.normalizeContinuityBible(
			videoData.continuity_bible,
		);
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
				cast,
				continuity,
				sceneCharacterIds: scene.characterIds,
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
			.select("scenes, user_id, prompt, visual_style, status, dirty_from_step, cast_bible, continuity_bible")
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
		const cast = Array.isArray(videoData.cast_bible)
			? videoData.cast_bible
					.map((profile) => this.normalizeCharacterProfile(profile))
					.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
			: [];
		const continuity = this.normalizeContinuityBible(
			videoData.continuity_bible,
		);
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
				cast,
				continuity,
				sceneCharacterIds: scene.characterIds,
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

		const { error } = await this.fastify.supabase
			.from("projects")
			.delete()
			.eq("id", id);

		if (error) throw new Error(error.message);
	}
}
