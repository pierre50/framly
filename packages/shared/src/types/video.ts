export type VideoTemplate = "educatif" | "cinema" | "anime";
export type VideoTone = "humor" | "serious" | "dramatic";
export type VideoCategory =
	| "knowledge"
	| "transformation"
	| "speculative"
	| "embodied"
	| "atmospheric";
export type LegacyVideoVisualStyle =
	| "readable"
	| "cinematic"
	| "dream"
	| "surreal";
export type VideoVisualStyle =
	| "none"
	| "historical"
	| "science"
	| "documentary"
	| "construction"
	| "before_after"
	| "restoration"
	| "makeover"
	| "what_if"
	| "mashup"
	| "absurd"
	| "body"
	| "mental"
	| "pov"
	| "dreamcore"
	| "liminal"
	| "weirdcore"
	| "analog_horror"
	| "archive_vhs"
	| "ps2"
	| "disposable_film"
	| "editorial"
	| LegacyVideoVisualStyle;
export type VideoSubcategory =
	| "auto"
	| "knowledge_direct"
	| "historical_reconstruction"
	| "historical_power_shift"
	| "historical_daily_life"
	| "historical_battle_turning_point"
	| "historical_empire_decline"
	| "science_body_mechanism"
	| "science_chain_reaction"
	| "science_hidden_process"
	| "science_scale_comparison"
	| "science_disaster_process"
	| "documentary_observation"
	| "documentary_case_study"
	| "documentary_material_process"
	| "documentary_hidden_labor"
	| "build_ground_up"
	| "build_pool_project"
	| "build_outdoor_feature"
	| "build_structural_progress"
	| "construction_build_progress"
	| "construction_reveal"
	| "before_after_extreme_contrast"
	| "renovation_room_refresh"
	| "renovation_kitchen_redesign"
	| "renovation_bathroom_upgrade"
	| "renovation_facade_refresh"
	| "restoration_material_repair"
	| "restoration_furniture"
	| "restoration_vehicle"
	| "restoration_metalwork"
	| "restoration_object_detail"
	| "makeover_space_upgrade"
	| "makeover_personal_style"
	| "makeover_desk_setup"
	| "what_if_world_simulation"
	| "what_if_historical_divergence"
	| "what_if_visual_punchline"
	| "mashup_world_collision"
	| "mashup_character_swap"
	| "absurd_grounded_gag"
	| "absurd_deadpan_escalation"
	| "body_visible_symptom"
	| "body_survival_breakdown"
	| "body_internal_deterioration"
	| "mental_perception_drift"
	| "mental_loop_routine"
	| "pov_day_in_life"
	| "pov_profession_experience"
	| "pov_urbex_exploration"
	| "dreamcore_empty_drift"
	| "dreamcore_childhood_space"
	| "liminal_architecture"
	| "liminal_poolrooms"
	| "weirdcore_broken_logic"
	| "weirdcore_symbolic_clutter"
	| "analog_horror_recovered_threat"
	| "analog_horror_emergency_broadcast"
	| "archive_vhs_found_document"
	| "archive_vhs_training_tape"
	| "ps2_forgotten_level"
	| "ps2_boss_arena"
	| "disposable_film_lived_memory"
	| "disposable_film_night_out"
	| "editorial_fashion_tableau"
	| "editorial_product_glamour";
export type VideoAudioMode = "narration" | "none";
export type PublicationPlatform = "tiktok" | "youtube_short" | "youtube";
export type PublicationSyncStatus = "pending" | "synced" | "error";
export type ProjectAiCallStep =
	| "decompose"
	| "generate_image"
	| "generate_video";
export type ProjectAiCallRequestKind = "initial" | "json_retry";
export type ProjectAiCallStatus = "success" | "error";

export type VideoCharacter =
	| "none"
	| "everyman"
	| "skeleton"
	| "napoleon"
	| "samurai"
	| "scientist"
	| "astronaut"
	| "knight";
export type VideoStatus =
	| "pending"
	| "storyboard_ready"
	| "generating_audio"
	| "audio_ready"
	| "generating_images"
	| "images_ready"
	| "generating_videos"
	| "videos_ready"
	| "assembling"
	| "done"
	| "error";
export type VideoLanguage = "fr" | "en";
export type TargetDurationOption = 15 | 30 | 45 | 60;
export type VideoLastVisitedStep = 1 | 2 | 3 | 4 | 5;
export type VideoDirtyStep = 1 | 2 | 3 | 4;
export type SceneStatus =
	| "pending"
	| "generating_audio"
	| "generating_image"
	| "generating_video"
	| "done"
	| "error";
export type NarrationFitStatus = "ok" | "too_short" | "too_long";
export type SceneTransitionType =
	| "enter"
	| "approach"
	| "observe"
	| "discover"
	| "escalate"
	| "reveal"
	| "payoff";
export type SceneSignalMap = Record<string, string | null>;

export interface DecomposedScene {
	id: string;
	order: number;
	narration: string;
	sceneKeyword?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	transitionType?: SceneTransitionType | null;
	sceneSignals?: SceneSignalMap | null;
	imagePrompt: string;
	videoPrompt: string;
	duration: 5 | 7 | 10;
	promptQualityScore?: number | null;
	promptQualityWarnings?: string[] | null;
	promptRepairApplied?: boolean | null;
	audioUrl?: string | null;
	audioDurationSeconds?: number | null;
	narrationFitStatus?: NarrationFitStatus | null;
	narrationFitAttempts?: number | null;
	audioStale?: boolean;
	imageStale?: boolean;
	videoStale?: boolean;
	status?: SceneStatus;
	errorMessage?: string | null;
}

export interface StoryboardSceneBrief {
	id?: string;
	order: number;
	duration: 5 | 7 | 10;
	brief: string;
}

export interface VideoScene extends DecomposedScene {
	imageUrl: string | null;
	videoUrl: string | null;
	audioUrl: string | null;
	status: SceneStatus;
	errorMessage: string | null;
}

export interface FinalVideoVersion {
	id: string;
	projectId: string;
	videoUrl: string;
	versionNumber: number;
	createdAt: string;
}

export interface ProjectPublication {
	id: string;
	projectId: string;
	platform: PublicationPlatform;
	url: string;
	externalId: string | null;
	title: string | null;
	publishedAt: string | null;
	viewCount: number | null;
	likeCount: number | null;
	commentCount: number | null;
	lastSyncedAt: string | null;
	syncStatus: PublicationSyncStatus;
	syncError: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface ProjectAiCall {
	id: string;
	projectId: string | null;
	sceneId: string | null;
	traceGroupId: string;
	step: ProjectAiCallStep;
	requestKind: ProjectAiCallRequestKind | null;
	provider: string;
	model: string | null;
	status: ProjectAiCallStatus;
	inputTokens: number | null;
	outputTokens: number | null;
	totalTokens: number | null;
	costUsd: number | null;
	latencyMs: number | null;
	startedAt: string;
	finishedAt: string | null;
	systemPrompt: string | null;
	userPrompt: string | null;
	finalPrompt: string | null;
	requestPayload: Record<string, unknown>;
	responsePayload: Record<string, unknown> | null;
	responseText: string | null;
	errorMessage: string | null;
	metadata: Record<string, unknown>;
	createdAt: string;
	updatedAt: string;
}

export interface Video {
	id: string;
	userId: string;
	title: string | null;
	isFavorite: boolean;
	isArchived: boolean;
	archivedAt: string | null;
	lastVisitedStep: VideoLastVisitedStep;
	hasDraftChanges: boolean;
	dirtyFromStep: VideoDirtyStep | null;
	status: VideoStatus;
	template: VideoTemplate;
	language: VideoLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	subCategory: VideoSubcategory;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
	sceneCount: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	scenes: VideoScene[];
	finalVideoUrl: string | null;
	finalVideoVersions: FinalVideoVersion[];
	publications: ProjectPublication[];
	aiCalls?: ProjectAiCall[];
	creditCost: number;
	errorMessage: string | null;
	createdAt: string;
	updatedAt: string;
}

export type VideoListItem = Pick<
	Video,
	| "id"
	| "title"
	| "isFavorite"
	| "status"
	| "template"
	| "prompt"
	| "isArchived"
	| "archivedAt"
	| "createdAt"
	| "updatedAt"
	| "finalVideoUrl"
>;

export type SceneCountOption = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface DecomposeVideoBody {
	projectId?: string;
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	sceneBriefs?: StoryboardSceneBrief[];
	language: VideoLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	subCategory?: VideoSubcategory;
	audioMode?: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
}

export interface CreateVideoBody {
	prompt: string;
	template: VideoTemplate;
	language: VideoLanguage;
	character: VideoCharacter;
	scenes: DecomposedScene[];
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	subCategory?: VideoSubcategory;
	audioMode?: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	targetDurationSeconds?: TargetDurationOption;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	decomposeTraceGroupId?: string;
}

export interface CreateStoryboardProjectBody {
	prompt: string;
	template: VideoTemplate;
	language: VideoLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	subCategory?: VideoSubcategory;
	audioMode?: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	targetDurationSeconds?: TargetDurationOption;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	decomposeTraceGroupId?: string;
	storyboardScenes: StoryboardSceneBrief[];
}

export interface UpdateStoryboardProjectBody {
	storyboardScenes: StoryboardSceneBrief[];
}

export interface UpdateVideoLastVisitedStepBody {
	lastVisitedStep: VideoLastVisitedStep;
}

export interface UpdateVideoFavoriteBody {
	isFavorite: boolean;
}

export interface UpdateVideoMetaBody {
	title: string;
}

export interface UpdateVideoArchiveBody {
	isArchived: boolean;
}

export interface CreateProjectPublicationBody {
	platform: PublicationPlatform;
	url: string;
	title?: string | null;
	publishedAt?: string | null;
	viewCount?: number | null;
	likeCount?: number | null;
	commentCount?: number | null;
}

export interface UpdateProjectPublicationBody {
	platform?: PublicationPlatform;
	url?: string;
	title?: string | null;
	publishedAt?: string | null;
	viewCount?: number | null;
	likeCount?: number | null;
	commentCount?: number | null;
	syncStatus?: PublicationSyncStatus;
	syncError?: string | null;
}
