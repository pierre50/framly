export type VideoTemplate = "educatif" | "cinema" | "anime";
export type VideoTone = "humor" | "serious" | "dramatic";
export type VideoCategory =
	| "explain"
	| "transform"
	| "atmosphere"
	| "concept"
	| "feel";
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
export type VideoAudioMode = "narration" | "none";
export type PublicationPlatform = "tiktok" | "youtube_short" | "youtube";
export type PublicationSyncStatus = "pending" | "synced" | "error";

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

export interface DecomposedScene {
	id: string;
	order: number;
	narration: string;
	imagePrompt: string;
	videoPrompt: string;
	duration: 5 | 7 | 10;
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
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
	sceneCount: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	prompt: string;
	scenes: VideoScene[];
	finalVideoUrl: string | null;
	finalVideoVersions: FinalVideoVersion[];
	publications: ProjectPublication[];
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
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: VideoLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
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
	audioMode?: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	targetDurationSeconds?: TargetDurationOption;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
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
