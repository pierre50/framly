import type {
	SceneCountOption,
	SceneDurationOption,
	TargetDurationOption,
} from "../constants/videoDurations.js";

export type VideoTemplate = "educatif" | "cinema" | "anime";
export type VideoTone = "humor" | "serious" | "dramatic";
export type VideoCategory =
	| "knowledge"
	| "transformation"
	| "speculative"
	| "embodied"
	| "atmospheric"
	| "interview";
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
	| "street_interview"
	| "editorial"
	| "tutorial"
	| LegacyVideoVisualStyle;
export type VideoAudioMode = "narration" | "none";
export type ProjectVoiceGender = "female" | "male";
export type ProjectBriefIntent =
	| "explain"
	| "transform"
	| "interview"
	| "story"
	| "showcase"
	| "meme"
	| "atmosphere";
export type ProjectBriefFormat =
	| "narrated_short"
	| "street_interview"
	| "pov_discovery"
	| "before_after"
	| "found_footage"
	| "visual_story"
	| "vlog";
export type ProjectBriefCameraMode =
	| "third_person"
	| "first_person_pov"
	| "phone_vlog"
	| "raw_handheld"
	| "fixed_interview"
	| "macro_detail"
	| "surveillance";
export type ProjectBriefNarrativeDevice =
	| "voiceover"
	| "direct_address"
	| "testimonial"
	| "silent_visual"
	| "dialogue";
export type ProjectBriefSubjectType =
	| "person"
	| "place"
	| "object"
	| "process"
	| "concept"
	| "product";
export type ProjectBriefEnergy =
	| "calm"
	| "tense"
	| "fast"
	| "absurd"
	| "premium"
	| "eerie";
export type PublicationPlatform = "tiktok" | "youtube_short" | "youtube";
export type PublicationSyncStatus = "pending" | "synced" | "error";
export type ProjectAiCallStep =
	| "decompose"
	| "translate_narration"
	| "generate_audio"
	| "generate_image"
	| "generate_video";
export type ProjectAiCallRequestKind =
	| "initial"
	| "json_retry"
	| "speech_rewrite"
	| "safety_rewrite"
	| "media_prompts"
	| "visual_bible";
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
export type ProjectStatus =
	| "setup_draft"
	| "pending"
	| "storyboard_ready"
	| "decomposing"
	| "generating_storyboard"
	| "generating_audio"
	| "audio_ready"
	| "generating_images"
	| "images_ready"
	| "generating_videos"
	| "videos_ready"
	| "assembling"
	| "done"
	| "error";
export type ProjectLanguage = "fr" | "en";
export type ProjectOutputLanguage = ProjectLanguage;
export type ProjectLastVisitedStep = 1 | 2 | 3 | 4;
export type ProjectDirtyStep = 1 | 2 | 3 | 4;
export type ProjectVideoIdentityRisk = "normal" | "fragile_form" | "pov";
export type ProjectAmbienceSource = "builtin" | "custom";
export type SceneStatus =
	| "pending"
	| "generating_audio"
	| "generating_image"
	| "generating_video"
	| "done"
	| "error";
export type NarrationFitStatus = "ok" | "too_short" | "too_long";
export type SceneAssetSource = "generated" | "uploaded";
export type SceneTransitionType =
	| "enter"
	| "approach"
	| "observe"
	| "discover"
	| "escalate"
	| "reveal"
	| "payoff";
export type SceneSignalMap = Record<string, string | null>;

export interface ProjectCharacterReferenceImage {
	id: string;
	projectId: string;
	userId: string;
	characterId: string;
	fileName: string;
	storagePath: string;
	mimeType: string;
	sizeBytes: number;
	previewUrl: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface ProjectCharacterProfile {
	id: string;
	label: string;
	role: string;
	ageApprox: string | null;
	presentation: string | null;
	physicalTraits: string[];
	wardrobe: string[];
	renderIdentity: string[];
	videoIdentityRisk?: ProjectVideoIdentityRisk;
	relationshipNotes: string[];
	mustKeep: string[];
}

export interface ProjectLocationProfile {
	id: string;
	label: string;
	kind: string | null;
	anchorDetails: string[];
	mustKeep: string[];
}

export interface ProjectSettingProfile {
	place: string | null;
	year: string | null;
	region: string | null;
	culture: string | null;
	environmentType: string | null;
}

export interface ProjectSceneDirective {
	storyboardSceneId?: string | null;
	sceneOrder: number;
	dramaticRole?: string | null;
	locationId?: string | null;
	focusCharacterIds: string[];
	foregroundCharacterIds?: string[];
	backgroundCharacterIds?: string[];
	composition: string | null;
	emotionalState: string | null;
	relationshipDynamic: string | null;
	requiredContinuity: string[];
	environmentalCarryover: string[];
	excludedElements: string[];
	visibleConflict?: string | null;
	mustReveal?: string | null;
	startState?: string | null;
	endState?: string | null;
}

export interface ProjectSceneContract {
	storyboardSceneId?: string | null;
	sceneOrder: number;
	dramaticRole: string | null;
	focusCharacterIds: string[];
	foregroundCharacterIds: string[];
	backgroundCharacterIds: string[];
	focusLocationId: string | null;
	visibleConflict: string | null;
	mustReveal: string | null;
	mustNotInvent: string[];
	startState: string | null;
	endState: string | null;
}

export interface ProjectContinuityBible {
	timeOfDay: string | null;
	weather: string | null;
	era: string | null;
	locationContext: string | null;
	setting: ProjectSettingProfile | null;
	materialCulture: string[];
	forbiddenAnachronisms: string[];
	visualContinuityRules: string[];
	visualMotifs: string[];
	destructionProgression: string[];
	lightingProgression: string[];
	locations: ProjectLocationProfile[];
	sceneDirectives: ProjectSceneDirective[];
	sceneContracts: ProjectSceneContract[];
}

export interface ProjectBriefAnalysis {
	category: VideoCategory;
	visualStyle: VideoVisualStyle;
	confidence: number;
	intent: ProjectBriefIntent;
	format: ProjectBriefFormat;
	cameraMode: ProjectBriefCameraMode;
	narrativeDevice: ProjectBriefNarrativeDevice;
	subjectType: ProjectBriefSubjectType;
	energy: ProjectBriefEnergy;
	safetyNotes: string[];
	productionContract: {
		bibleRules: string[];
		storyboardRules: string[];
		narrationRules: string[];
		imagePromptRules: string[];
		videoPromptRules: string[];
		negativeRules: string[];
	};
	productionProfile: {
		formatGrammar: string;
		cameraGrammar: string[];
		sceneCadence: {
			targetSceneCount: number | null;
			targetSceneCountsByDuration: Partial<
				Record<TargetDurationOption, number>
			>;
			preferredDurations: SceneDurationOption[];
		};
		narrationGrammar: string[];
		imageGrammar: string[];
		videoGrammar: string[];
		forbiddenRules: string[];
		/** Visual rendering aesthetic when visualStyle encodes a format grammar (e.g. street_interview, pov, vlog). Null when visualStyle is already the aesthetic. */
		aestheticStyle: VideoVisualStyle | null;
	};
	productionHints: {
		likelyNeedsConsistentCharacter: boolean;
		likelyNeedsContinuityBible: boolean;
		recommendedAudioMode: VideoAudioMode;
		recommendedTemplate: VideoTemplate;
		recommendedTone: VideoTone;
		recommendedDuration: TargetDurationOption;
		/** How this video proves its point: contrast, process, accumulation, testimony, or atmosphere. Helps distinguish transformation sub-cases. */
		proofMode:
			| "contrast"
			| "process"
			| "accumulation"
			| "testimony"
			| "atmosphere"
			| null;
	};
}

export interface DecomposedScene {
	id: string;
	order: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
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
	duration: SceneDurationOption;
	imagePromptReady?: boolean;
	audioUrl?: string | null;
	audioDurationSeconds?: number | null;
	narrationFitStatus?: NarrationFitStatus | null;
	narrationFitAttempts?: number | null;
	imageSource?: SceneAssetSource | null;
	videoSource?: SceneAssetSource | null;
	audioStale?: boolean;
	imageStale?: boolean;
	videoStale?: boolean;
	status?: SceneStatus;
	errorMessage?: string | null;
}

export interface StoryboardSceneBrief {
	id?: string;
	order: number;
	duration: SceneDurationOption;
	brief: string;
	characterIds?: string[];
	narrativeRole?: string;
	userBeat?: string;
	visualBeat?: string;
	reveal?: string;
	mustPreserve?: string[];
	forbidden?: string[];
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
	language: ProjectOutputLanguage;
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

export interface Project {
	id: string;
	userId: string;
	title: string | null;
	isFavorite: boolean;
	isArchived: boolean;
	archivedAt: string | null;
	lastVisitedStep: ProjectLastVisitedStep;
	hasDraftChanges: boolean;
	dirtyFromStep: ProjectDirtyStep | null;
	status: ProjectStatus;
	template: VideoTemplate;
	language: ProjectLanguage;
	outputLanguages: ProjectOutputLanguage[];
	character: VideoCharacter;
	tone: VideoTone;
	audioMode: VideoAudioMode;
	voiceGender: ProjectVoiceGender;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
	customAmbienceTrackId: string | null;
	sceneCount: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	prompt: string;
	socialHashtags: string[];
	youtubeDescription: string | null;
	briefAnalysis: ProjectBriefAnalysis | null;
	storyboardScenes: StoryboardSceneBrief[];
	casting: ProjectCharacterProfile[];
	characterReferenceImages: ProjectCharacterReferenceImage[];
	continuity: ProjectContinuityBible | null;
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

export type ProjectListItem = Pick<
	Project,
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

export type { SceneCountOption, SceneDurationOption, TargetDurationOption };

export interface DecomposeProjectBody {
	projectId?: string;
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	sceneBriefs?: StoryboardSceneBrief[];
	language: ProjectLanguage;
	outputLanguages?: ProjectOutputLanguage[];
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	audioMode?: VideoAudioMode;
	voiceGender?: ProjectVoiceGender;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	customAmbienceTrackId?: string | null;
	socialHashtags?: string[];
	youtubeDescription?: string | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
}

export interface GenerateStoryboardBody {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: ProjectLanguage;
	outputLanguages?: ProjectOutputLanguage[];
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	audioMode?: VideoAudioMode;
	voiceGender?: ProjectVoiceGender;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	customAmbienceTrackId?: string | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
}

export interface CreateProjectDraftBody {
	prompt: string;
	language: ProjectLanguage;
	visualStyle?: VideoVisualStyle;
	targetDurationSeconds?: TargetDurationOption;
}

export interface CreateProjectBody {
	prompt: string;
	template: VideoTemplate;
	language: ProjectLanguage;
	outputLanguages?: ProjectOutputLanguage[];
	character: VideoCharacter;
	scenes: DecomposedScene[];
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	audioMode?: VideoAudioMode;
	voiceGender?: ProjectVoiceGender;
	keepSourceAudioWhenAvailable?: boolean;
	targetDurationSeconds?: TargetDurationOption;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	customAmbienceTrackId?: string | null;
	socialHashtags?: string[];
	youtubeDescription?: string | null;
	decomposeTraceGroupId?: string;
	briefAnalysis?: ProjectBriefAnalysis | null;
}

export interface CreateStoryboardProjectBody {
	prompt: string;
	template: VideoTemplate;
	language: ProjectLanguage;
	outputLanguages?: ProjectOutputLanguage[];
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle?: VideoVisualStyle;
	audioMode?: VideoAudioMode;
	voiceGender?: ProjectVoiceGender;
	keepSourceAudioWhenAvailable?: boolean;
	targetDurationSeconds?: TargetDurationOption;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	customAmbienceTrackId?: string | null;
	decomposeTraceGroupId?: string;
	storyboardScenes: StoryboardSceneBrief[];
	videoTitle?: string;
	socialHashtags?: string[];
	youtubeDescription?: string | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
}

export interface UpdateStoryboardProjectBody {
	storyboardScenes: StoryboardSceneBrief[];
}

export interface UpdateProjectLastVisitedStepBody {
	lastVisitedStep: ProjectLastVisitedStep;
}

export interface UpdateProjectFavoriteBody {
	isFavorite: boolean;
}

export interface UpdateProjectMetaBody {
	title: string;
}

export interface UpdateProjectSetupBody {
	template?: VideoTemplate;
	outputLanguages?: ProjectOutputLanguage[];
	audioMode?: VideoAudioMode;
	voiceGender?: ProjectVoiceGender;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	customAmbienceTrackId?: string | null;
}

export interface UpdateProjectArchiveBody {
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
