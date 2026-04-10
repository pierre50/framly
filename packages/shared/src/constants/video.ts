import type {
	LegacyVideoVisualStyle,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
	VideoSubcategory,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "../types/video.js";
import type { AppLanguage } from "../i18n/web.js";
import { getVideoUiCopy } from "../i18n/video-ui.js";

export const SCENE_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
export const SCENE_DURATION_OPTIONS = [5, 7, 10] as const;
export const TARGET_DURATION_OPTIONS = [15, 30, 45, 60] as const;

type CharacterOption = {
	id: VideoCharacter;
};

type TemplateOption = {
	id: VideoTemplate;
};

type CategoryOption = {
	id: VideoCategory;
};

type VisualStyleOption = {
	id: VideoVisualStyle;
};

type AudioModeOption = {
	id: VideoAudioMode;
};

type SubcategoryOption = {
	id: VideoSubcategory;
	visualStyles: readonly VideoVisualStyle[];
};

const LEGACY_SUBCATEGORY_ALIASES: Partial<Record<VideoSubcategory, VideoSubcategory>> = {
	construction_build_progress: "build_structural_progress",
	construction_reveal: "build_structural_progress",
	before_after_extreme_contrast: "renovation_room_refresh",
	restoration_material_repair: "restoration_object_detail",
};

export const CHARACTER_OPTIONS: readonly CharacterOption[] = [
	{ id: "none" },
	{ id: "everyman" },
	{ id: "skeleton" },
	{ id: "napoleon" },
	{ id: "samurai" },
	{ id: "scientist" },
	{ id: "astronaut" },
	{ id: "knight" },
];

export const TEMPLATE_META: readonly TemplateOption[] = [
	{ id: "educatif" },
	{ id: "cinema" },
	{ id: "anime" },
] as const;

export const VIDEO_TEMPLATE_STYLES: Record<VideoTemplate, string> = {
	educatif:
		"stylized 3D animation, bold readable shapes, expressive character acting, bright controlled color palette, clean materials, high subject clarity",
	cinema:
		"strict photorealistic cinematic frame, live-action film still, dramatic natural lighting, grounded textures, strong foreground subject, restrained color grading, realistic depth, no illustration, no drawing, no painting, no cartoon, no anime, no concept art",
	anime:
		"dynamic anime illustration, crisp linework, cel shading, graphic contrast, expressive poses, clear focal subject, energetic composition",
};

export const VIDEO_VISUAL_STYLE_STYLES: Record<VideoVisualStyle, string> = {
	none: "instantly readable short-form composition, clean focal hierarchy, grounded visual logic, mobile-first clarity",
	historical:
		"historically grounded short-form storytelling, precise period details, cause-and-consequence readability, documentary clarity",
	science:
		"clear educational visualization, grounded cause-and-effect logic, readable mechanisms, premium explainer framing",
	documentary:
		"documentary realism, observational framing, clear environmental context, grounded visual evidence",
	construction:
		"physical build progression, grounded chantier realism, visible materials and tools, before-to-after readability",
	before_after:
		"grounded renovation storytelling, clear old-versus-new contrast, room-by-room refresh, readable transformation progression",
	restoration:
		"craft-focused restoration detail, aged materials, visible repair stages, tactile before-and-after contrast",
	makeover:
		"premium makeover reveal, aspirational transformation, polished lifestyle realism, satisfying visual upgrade",
	what_if:
		"clear alternate-history hook, high-contrast visual premise, immediate divergence from reality, thumbnail-friendly readability",
	mashup:
		"unexpected world collision, readable absurd contrast, one strong impossible concept, viral short-form clarity",
	absurd:
		"bold absurd premise, instantly readable surreal contrast, compact comedic escalation, mobile-first clarity",
	body: "immersive body-state storytelling, sensory emphasis, grounded physical signals, internal experience made visible",
	mental:
		"subjective mental-state storytelling, emotional atmosphere, perception shifts, grounded but immersive mood",
	pov: "first-person immersion, direct experiential framing, subjective camera logic, visceral short-form readability",
	dreamcore:
		"dreamcore nostalgia, pastel emptiness, soft haze, abandoned leisure spaces, poetic liminal beauty",
	liminal:
		"liminal emptiness, transitional architecture, eerie stillness, fluorescent or veiled light, unsettling banality",
	weirdcore:
		"weirdcore internet surrealism, strange signage, broken logic, childlike unease, uncanny symbolic clutter",
	analog_horror:
		"analog horror tension, degraded media texture, VHS noise, surveillance dread, ominous archival realism",
	archive_vhs:
		"archival document aesthetic, VHS or broadcast degradation, found-footage realism, dated media texture, recovered evidence mood",
	ps2: "PS2-era game nostalgia, low-poly geometry, foggy digital space, retro 3D textures, uncanny playable emptiness",
	disposable_film:
		"disposable camera realism, direct flash, imperfect candid framing, grain, overexposed highlights, lived-in memory",
	editorial:
		"editorial fashion image-making, sculpted light, intentional styling, premium composition, magazine-grade polish",
	readable:
		"instantly readable short-form composition, clean focal hierarchy, grounded visual logic, mobile-first clarity",
	cinematic:
		"atmospheric cinematic mood, richer texture, dramatic depth, elegant composition, premium visual polish",
	dream:
		"dreamlike atmosphere, soft haze, poetic surrealism, floating details, gently unreal visual logic, hypnotic beauty",
	surreal:
		"uncanny surrealism, impossible scale, distorted architecture, symbolic imagery, strange but cohesive dream logic",
};

export const VIDEO_GENERATION_CANCEL_REQUESTED =
	"__video_generation_cancel_requested__";

export const VIDEO_CATEGORY_OPTIONS: readonly CategoryOption[] = [
	{ id: "knowledge" },
	{ id: "transformation" },
	{ id: "speculative" },
	{ id: "embodied" },
	{ id: "atmospheric" },
];

export const VISUAL_STYLE_OPTIONS: readonly VisualStyleOption[] = [
	{ id: "none" },
	{ id: "historical" },
	{ id: "science" },
	{ id: "documentary" },
	{ id: "construction" },
	{ id: "before_after" },
	{ id: "restoration" },
	{ id: "makeover" },
	{ id: "what_if" },
	{ id: "mashup" },
	{ id: "absurd" },
	{ id: "body" },
	{ id: "mental" },
	{ id: "pov" },
	{ id: "dreamcore" },
	{ id: "liminal" },
	{ id: "weirdcore" },
	{ id: "analog_horror" },
	{ id: "archive_vhs" },
	{ id: "ps2" },
	{ id: "disposable_film" },
	{ id: "editorial" },
];

export function getVisualStyleDefaults(
	visualStyle: VideoVisualStyle | null | undefined,
): Partial<{
	audioMode: VideoAudioMode;
	character: VideoCharacter;
	tone: VideoTone;
}> {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);

	switch (normalizedStyle) {
		case "historical":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "science":
			return {
				audioMode: "narration",
				character: "scientist",
				tone: "serious",
			};
		case "documentary":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "what_if":
			return {
				audioMode: "narration",
				character: "everyman",
				tone: "serious",
			};
		case "mashup":
		case "absurd":
			return {
				audioMode: "narration",
				character: "skeleton",
				tone: "humor",
			};
		case "body":
		case "mental":
		case "pov":
			return {
				audioMode: "narration",
				character: "none",
				tone: "dramatic",
			};
		case "dreamcore":
		case "liminal":
		case "weirdcore":
			return {
				audioMode: "none",
				character: "none",
				tone: "serious",
			};
		case "analog_horror":
			return {
				audioMode: "none",
				character: "none",
				tone: "dramatic",
			};
		case "archive_vhs":
			return {
				audioMode: "none",
				character: "none",
				tone: "serious",
			};
		case "ps2":
			return {
				audioMode: "narration",
				character: "none",
				tone: "serious",
			};
		case "disposable_film":
			return {
				audioMode: "narration",
				character: "everyman",
				tone: "serious",
			};
		case "editorial":
			return {
				audioMode: "narration",
				character: "everyman",
				tone: "serious",
			};
		default:
			return {};
	}
}

export const AUDIO_MODE_OPTIONS: readonly AudioModeOption[] = [
	{ id: "narration" },
	{ id: "none" },
];

export const VIDEO_SUBCATEGORY_OPTIONS: readonly SubcategoryOption[] = [
	{ id: "auto", visualStyles: VISUAL_STYLE_OPTIONS.map((option) => option.id) },
	{ id: "knowledge_direct", visualStyles: ["none"] },
	{
		id: "historical_reconstruction",
		visualStyles: ["historical"],
	},
	{
		id: "historical_power_shift",
		visualStyles: ["historical"],
	},
	{
		id: "historical_daily_life",
		visualStyles: ["historical"],
	},
	{
		id: "historical_battle_turning_point",
		visualStyles: ["historical"],
	},
	{
		id: "historical_empire_decline",
		visualStyles: ["historical"],
	},
	{
		id: "science_body_mechanism",
		visualStyles: ["science"],
	},
	{
		id: "science_chain_reaction",
		visualStyles: ["science"],
	},
	{
		id: "science_hidden_process",
		visualStyles: ["science"],
	},
	{
		id: "science_scale_comparison",
		visualStyles: ["science"],
	},
	{
		id: "science_disaster_process",
		visualStyles: ["science"],
	},
	{
		id: "documentary_observation",
		visualStyles: ["documentary"],
	},
	{
		id: "documentary_case_study",
		visualStyles: ["documentary"],
	},
	{
		id: "documentary_material_process",
		visualStyles: ["documentary"],
	},
	{
		id: "documentary_hidden_labor",
		visualStyles: ["documentary"],
	},
	{
		id: "build_ground_up",
		visualStyles: ["construction"],
	},
	{
		id: "build_pool_project",
		visualStyles: ["construction"],
	},
	{
		id: "build_outdoor_feature",
		visualStyles: ["construction"],
	},
	{
		id: "build_structural_progress",
		visualStyles: ["construction"],
	},
	{
		id: "construction_build_progress",
		visualStyles: ["construction", "before_after"],
	},
	{
		id: "construction_reveal",
		visualStyles: ["construction", "before_after"],
	},
	{
		id: "before_after_extreme_contrast",
		visualStyles: ["before_after"],
	},
	{
		id: "renovation_room_refresh",
		visualStyles: ["before_after"],
	},
	{
		id: "renovation_kitchen_redesign",
		visualStyles: ["before_after"],
	},
	{
		id: "renovation_bathroom_upgrade",
		visualStyles: ["before_after"],
	},
	{
		id: "renovation_facade_refresh",
		visualStyles: ["before_after"],
	},
	{
		id: "restoration_material_repair",
		visualStyles: ["restoration"],
	},
	{
		id: "restoration_furniture",
		visualStyles: ["restoration"],
	},
	{
		id: "restoration_vehicle",
		visualStyles: ["restoration"],
	},
	{
		id: "restoration_metalwork",
		visualStyles: ["restoration"],
	},
	{
		id: "restoration_object_detail",
		visualStyles: ["restoration"],
	},
	{
		id: "makeover_space_upgrade",
		visualStyles: ["makeover"],
	},
	{
		id: "makeover_personal_style",
		visualStyles: ["makeover", "editorial"],
	},
	{
		id: "makeover_desk_setup",
		visualStyles: ["makeover", "editorial"],
	},
	{
		id: "what_if_world_simulation",
		visualStyles: ["what_if"],
	},
	{
		id: "what_if_historical_divergence",
		visualStyles: ["what_if", "historical"],
	},
	{
		id: "what_if_visual_punchline",
		visualStyles: ["what_if"],
	},
	{
		id: "mashup_world_collision",
		visualStyles: ["mashup"],
	},
	{
		id: "mashup_character_swap",
		visualStyles: ["mashup"],
	},
	{
		id: "absurd_grounded_gag",
		visualStyles: ["absurd"],
	},
	{
		id: "absurd_deadpan_escalation",
		visualStyles: ["absurd"],
	},
	{
		id: "body_visible_symptom",
		visualStyles: ["body"],
	},
	{
		id: "body_survival_breakdown",
		visualStyles: ["body"],
	},
	{
		id: "body_internal_deterioration",
		visualStyles: ["body", "science"],
	},
	{
		id: "mental_perception_drift",
		visualStyles: ["mental"],
	},
	{
		id: "mental_loop_routine",
		visualStyles: ["mental"],
	},
	{
		id: "pov_day_in_life",
		visualStyles: ["pov"],
	},
	{
		id: "pov_profession_experience",
		visualStyles: ["pov", "documentary"],
	},
	{
		id: "pov_urbex_exploration",
		visualStyles: ["pov", "liminal", "analog_horror", "archive_vhs"],
	},
	{
		id: "dreamcore_empty_drift",
		visualStyles: ["dreamcore"],
	},
	{
		id: "dreamcore_childhood_space",
		visualStyles: ["dreamcore", "liminal"],
	},
	{
		id: "liminal_architecture",
		visualStyles: ["liminal"],
	},
	{
		id: "liminal_poolrooms",
		visualStyles: ["liminal", "dreamcore"],
	},
	{
		id: "weirdcore_broken_logic",
		visualStyles: ["weirdcore"],
	},
	{
		id: "weirdcore_symbolic_clutter",
		visualStyles: ["weirdcore"],
	},
	{
		id: "analog_horror_recovered_threat",
		visualStyles: ["analog_horror"],
	},
	{
		id: "analog_horror_emergency_broadcast",
		visualStyles: ["analog_horror", "archive_vhs"],
	},
	{
		id: "archive_vhs_found_document",
		visualStyles: ["archive_vhs"],
	},
	{
		id: "archive_vhs_training_tape",
		visualStyles: ["archive_vhs"],
	},
	{
		id: "ps2_forgotten_level",
		visualStyles: ["ps2"],
	},
	{
		id: "ps2_boss_arena",
		visualStyles: ["ps2"],
	},
	{
		id: "disposable_film_lived_memory",
		visualStyles: ["disposable_film"],
	},
	{
		id: "disposable_film_night_out",
		visualStyles: ["disposable_film"],
	},
	{
		id: "editorial_fashion_tableau",
		visualStyles: ["editorial"],
	},
	{
		id: "editorial_product_glamour",
		visualStyles: ["editorial"],
	},
] as const;

export const AMBIENCE_TRACKS = [
	{
		id: "limanal-voicemod",
		label: "Liminal",
		description: "Ambiance etrange, lente, presque vide",
		tags: ["liminal", "dreamcore", "backrooms", "empty", "slow"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/limanal-made-with-Voicemod.mp3",
	},
	{
		id: "bleach-slowed",
		label: "Bleach Slowed",
		description: "Triste, etire, melancolique",
		tags: ["sad", "nostalgic", "melancholic", "slow", "emotive"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/bleach-slowed-reverb-made-with-Voicemod.mp3",
	},
	{
		id: "swimming-flawed-mangoes",
		label: "Swimming",
		description: "Doux, introspectif, nocturne",
		tags: ["soft", "night", "introspective", "dreamy", "indie"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-swimming-made-with-Voicemod.mp3",
	},
	{
		id: "where-is-my-mind-slowed",
		label: "Where Is My Mind",
		description: "Planant, nostalgique, un peu flou",
		tags: ["nostalgic", "dreamy", "floating", "indie", "slow"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/where-is-my-mind-slowed-made-with-Voicemod.mp3",
	},
	{
		id: "idea-22",
		label: "Idea 22",
		description: "Neutre, minimal, facile a poser en fond",
		tags: ["neutral", "minimal", "clean", "background"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/idea-22-made-with-Voicemod.mp3",
	},
	{
		id: "dramamine-flawed-mangoes",
		label: "Dramamine",
		description: "Indie lent, flottant, sensible",
		tags: ["indie", "dreamy", "soft", "sensitive", "night"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-dramamine-made-with-Voicemod.mp3",
	},
	{
		id: "dont-stop-slowed",
		label: "Don't Stop",
		description: "Rythme doux, un peu retro, plus vivant",
		tags: ["retro", "uplifting", "moving", "y2k", "tempo"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/don%27t-stop-slowed-made-with-Voicemod.mp3",
	},
	{
		id: "backrooms-lovely-bastards",
		label: "Backrooms",
		description: "Bizarre, memecore, internet-core",
		tags: ["backrooms", "weirdcore", "meme", "internet", "uncanny"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/backrooms-music-__-lovely-bastards-x-meet-the-frownies-made-with-Voicemod.mp3",
	},
	{
		id: "warm-nights-xori",
		label: "Warm Nights",
		description: "Lofi chaud, detendu, soir d'ete",
		tags: ["lofi", "warm", "summer", "cozy", "night"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/xori---warm-nights-made-with-Voicemod.mp3",
	},
	{
		id: "temporex-numbers",
		label: "Numbers",
		description: "Intro loop propre, tension douce",
		tags: ["tension", "clean", "intro", "cinematic", "build"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/temporex-numbers-(instrumental-perfect-intro-loop)-made-with-Voicemod.mp3",
	},
	{
		id: "burning-memory",
		label: "Burning Memory",
		description: "Vintage, fragile, nostalgie lourde",
		tags: ["vintage", "memory", "haunting", "nostalgic", "sad"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/its-just-a-burning-memory-made-with-Voicemod.mp3",
	},
	{
		id: "aquatic-ambience",
		label: "Aquatic",
		description: "Sous-marin, calme, espace liquide",
		tags: ["water", "pool", "aquatic", "calm", "ambient"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/aquatic-ambience-made-with-Voicemod.mp3",
	},
	{
		id: "7-weeks-3-days",
		label: "7 Weeks & 3 Days",
		description: "Intro lente, emotive, accroche rapide",
		tags: ["emotive", "hook", "nostalgic", "indie", "dreamy"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/7-weeks-%26-3-days-intro-loop-luigi-version-(slowed)-made-with-Voicemod.mp3",
	},
] as const;

export function getCharacterOptions(language: AppLanguage) {
	const copy = getVideoUiCopy(language);

	return CHARACTER_OPTIONS.map((option) => ({
		...option,
		...copy.videoSetup.characters[option.id],
	}));
}

export function getTemplateMeta(language: AppLanguage) {
	const copy = getVideoUiCopy(language);

	return TEMPLATE_META.map((option) => ({
		...option,
		...copy.videoSetup.templates[option.id],
	}));
}

export function getVideoCategoryOptions(language: AppLanguage) {
	const copy = getVideoUiCopy(language);

	return VIDEO_CATEGORY_OPTIONS.map((option) => ({
		...option,
		...copy.videoSetup.categories[option.id],
	}));
}

export function getVisualStyleCategory(
	visualStyle: VideoVisualStyle | null | undefined,
): VideoCategory | null {
	switch (normalizeVideoVisualStyle(visualStyle)) {
		case "none":
			return null;
		case "historical":
		case "science":
		case "documentary":
			return "knowledge";
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return "transformation";
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
		case "editorial":
			return "atmospheric";
		case "what_if":
		case "mashup":
		case "absurd":
			return "speculative";
		case "body":
		case "mental":
		case "pov":
			return "embodied";
		default:
			return null;
	}
}

export function getVisualStyleOptions(
	language: AppLanguage,
	category?: VideoCategory | null,
) {
	const copy = getVideoUiCopy(language);

	return VISUAL_STYLE_OPTIONS.filter((option) =>
		category ? getVisualStyleCategory(option.id) === category : true,
	).map((option) => ({
		...option,
		...copy.videoSetup.visualStyles[normalizeVideoVisualStyle(option.id)],
	}));
}

export function getAudioModeOptions(language: AppLanguage) {
	const copy = getVideoUiCopy(language);

	return AUDIO_MODE_OPTIONS.map((option) => ({
		...option,
		...copy.videoSetup.audioModes[option.id],
	}));
}

export function normalizeVideoSubcategory(
	subCategory: VideoSubcategory | null | undefined,
): VideoSubcategory {
	if (!subCategory) return "auto";
	return LEGACY_SUBCATEGORY_ALIASES[subCategory] ?? subCategory;
}

export function isVideoSubcategoryCompatible(
	subCategory: VideoSubcategory | null | undefined,
	visualStyle: VideoVisualStyle | null | undefined,
) {
	if (!subCategory || subCategory === "auto") return true;
	const normalizedSubCategory = normalizeVideoSubcategory(subCategory);
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const option = VIDEO_SUBCATEGORY_OPTIONS.find(
		(item) => item.id === normalizedSubCategory,
	);
	if (!option) return false;
	return option.visualStyles.includes(normalizedVisualStyle);
}

export function getVideoSubcategoryOptions(
	language: AppLanguage,
	visualStyle: VideoVisualStyle | null | undefined,
) {
	const copy = getVideoUiCopy(language);
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);

	return VIDEO_SUBCATEGORY_OPTIONS.filter(
		(option) =>
			option.id === "auto" ||
			option.visualStyles.includes(normalizedVisualStyle),
	)
		.filter(
			(option) =>
				!Object.prototype.hasOwnProperty.call(
					LEGACY_SUBCATEGORY_ALIASES,
					option.id,
				),
		)
		.map((option) => ({
		...option,
		...copy.videoSetup.subcategories[option.id],
	}));
}

export function getAmbienceTracks(language: AppLanguage) {
	const copy = getVideoUiCopy(language);

	return AMBIENCE_TRACKS.map((track) => ({
		...track,
		description:
			copy.videoSetup.ambienceDescriptions[track.id] ?? track.description,
	}));
}

export function getAmbienceTrackById(trackId: string | null | undefined) {
	if (!trackId) return null;
	return AMBIENCE_TRACKS.find((track) => track.id === trackId) ?? null;
}

export function normalizeVideoVisualStyle(
	value: VideoVisualStyle | null | undefined,
): Exclude<VideoVisualStyle, LegacyVideoVisualStyle> {
	switch (value) {
		case "readable":
			return "none";
		case "cinematic":
			return "editorial";
		case "dream":
			return "dreamcore";
		case "surreal":
			return "weirdcore";
		case "none":
		case "historical":
		case "science":
		case "documentary":
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
		case "what_if":
		case "mashup":
		case "absurd":
		case "body":
		case "mental":
		case "pov":
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
		case "editorial":
			return value;
		default:
			return "none";
	}
}

export function getDefaultToneForVisualStyle(
	visualStyle: VideoVisualStyle | null | undefined,
): VideoTone {
	return getVisualStyleDefaults(visualStyle).tone ?? "serious";
}

function normalizeAmbienceText(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function getSuggestedAmbienceTrackIds(params: {
	prompt?: string | null;
	visualStyle?: VideoVisualStyle | null;
	template?: VideoTemplate | null;
	tone?: VideoTone | null;
}) {
	const normalizedStyle = normalizeVideoVisualStyle(params.visualStyle);
	const context = normalizeAmbienceText(
		[
			params.prompt ?? "",
			normalizedStyle,
			params.template ?? "",
			params.tone ?? "",
		].join(" "),
	);

	const preferredTags = new Set<string>();

	if (
		[
			"dreamcore",
			"liminal",
			"backrooms",
			"poolrooms",
			"weirdcore",
			"vide",
			"empty",
		].some((keyword) => context.includes(keyword))
	) {
		preferredTags.add("liminal");
		preferredTags.add("dreamy");
		preferredTags.add("backrooms");
	}

	if (
		["piscine", "pool", "water", "eau", "aquatic", "underwater"].some(
			(keyword) => context.includes(keyword),
		)
	) {
		preferredTags.add("water");
		preferredTags.add("pool");
		preferredTags.add("aquatic");
		preferredTags.add("ambient");
	}

	if (
		["nostalgia", "nostalgie", "memory", "souvenir", "retro", "melancol"].some(
			(keyword) => context.includes(keyword),
		)
	) {
		preferredTags.add("nostalgic");
		preferredTags.add("vintage");
		preferredTags.add("sad");
	}

	if (normalizedStyle === "dreamcore") {
		preferredTags.add("dreamy");
		preferredTags.add("soft");
	}

	if (["historical", "science", "documentary"].includes(normalizedStyle)) {
		preferredTags.add("clean");
		preferredTags.add("background");
	}

	if (
		["construction", "before_after", "restoration", "makeover"].includes(
			normalizedStyle,
		)
	) {
		preferredTags.add("clean");
		preferredTags.add("cinematic");
		preferredTags.add("build");
	}

	if (normalizedStyle === "liminal") {
		preferredTags.add("liminal");
		preferredTags.add("ambient");
	}

	if (normalizedStyle === "weirdcore") {
		preferredTags.add("uncanny");
		preferredTags.add("weirdcore");
		preferredTags.add("meme");
	}

	if (normalizedStyle === "analog_horror") {
		preferredTags.add("haunting");
		preferredTags.add("uncanny");
		preferredTags.add("tension");
	}

	if (normalizedStyle === "archive_vhs") {
		preferredTags.add("haunting");
		preferredTags.add("vintage");
		preferredTags.add("clean");
	}

	if (normalizedStyle === "ps2") {
		preferredTags.add("retro");
		preferredTags.add("ambient");
	}

	if (normalizedStyle === "disposable_film") {
		preferredTags.add("indie");
		preferredTags.add("nostalgic");
		preferredTags.add("night");
	}

	if (["what_if", "mashup", "absurd"].includes(normalizedStyle)) {
		preferredTags.add("hook");
		preferredTags.add("moving");
	}

	if (["body", "mental", "pov"].includes(normalizedStyle)) {
		preferredTags.add("emotive");
		preferredTags.add("introspective");
	}

	if (normalizedStyle === "editorial" || params.template === "cinema") {
		preferredTags.add("cinematic");
		preferredTags.add("tension");
	}

	if (params.tone === "dramatic") {
		preferredTags.add("tension");
		preferredTags.add("emotive");
	}

	if (params.tone === "humor") {
		preferredTags.add("meme");
		preferredTags.add("moving");
	}

	if (!preferredTags.size) return [];

	return AMBIENCE_TRACKS.map((track) => {
		const score = track.tags.reduce(
			(total, tag) => total + (preferredTags.has(tag) ? 1 : 0),
			0,
		);

		return { id: track.id, score };
	})
		.filter((track) => track.score > 0)
		.sort((a, b) => b.score - a.score)
		.slice(0, 3)
		.map((track) => track.id);
}
