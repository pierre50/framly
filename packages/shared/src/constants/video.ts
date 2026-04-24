import { getVideoUiCopy } from "../i18n/video-ui.js";
import type { AppLanguage } from "../i18n/web.js";
import type {
	LegacyVideoVisualStyle,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "../types/video.js";
import {
	SCENE_COUNT_OPTIONS,
	SCENE_DURATION_OPTIONS,
	TARGET_DURATION_OPTIONS,
} from "./videoDurations.js";

export { SCENE_COUNT_OPTIONS, SCENE_DURATION_OPTIONS, TARGET_DURATION_OPTIONS };
export type {
	SceneCountOption,
	SceneDurationOption,
	TargetDurationOption,
} from "./videoDurations.js";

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

type NormalizedVideoVisualStyle = Exclude<
	VideoVisualStyle,
	LegacyVideoVisualStyle
>;

type AmbienceTrack = {
	id: string;
	label: string;
	description: string;
	tags: readonly string[];
	url: string;
	preferredCategories?: readonly VideoCategory[];
	preferredVisualStyles?: readonly NormalizedVideoVisualStyle[];
	preferredTemplates?: readonly VideoTemplate[];
	preferredTones?: readonly VideoTone[];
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
		"strict hyperreal live-action capture, grounded textures, believable smartphone-style color, natural or neutral light, strong readable subject, restrained grading, realistic depth, no illustration, no drawing, no painting, no cartoon, no anime, no concept art",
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
	street_interview:
		"raw vertical daytime smartphone street interview, chest-up medium close-up, slight three-quarter angle, interviewer-held microphone entering from frame edge, ordinary public background, calm natural daylight, attractive natural real person, no cinematic polish",
	editorial:
		"editorial fashion image-making, sculpted light, intentional styling, premium composition, magazine-grade polish",
	readable:
		"instantly readable short-form composition, clean focal hierarchy, grounded visual logic, mobile-first clarity",
	cinematic:
		"hyperreal live-action mood, grounded texture, believable camera color, natural depth, premium but captured realism",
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
	{ id: "interview" },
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
	{ id: "street_interview" },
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
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "documentary":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "what_if":
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "mashup":
		case "absurd":
			return { audioMode: "narration", character: "none", tone: "humor" };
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
			return { audioMode: "narration", character: "none", tone: "serious" };
		case "street_interview":
			return { audioMode: "none", character: "none", tone: "serious" };
		case "editorial":
			return { audioMode: "narration", character: "none", tone: "serious" };
		default:
			return {};
	}
}

// Central character presets are deprecated in active flows.
// Keep accepting legacy values at the API/type level, but collapse them to `none`
// so old payloads or stored projects cannot reactivate the removed behavior.
export function normalizeVideoCharacter(
	_character: VideoCharacter | null | undefined,
): VideoCharacter {
	return "none";
}

export const AUDIO_MODE_OPTIONS: readonly AudioModeOption[] = [
	{ id: "narration" },
	{ id: "none" },
];

export const AMBIENCE_TRACKS: readonly AmbienceTrack[] = [
	{
		id: "limanal-voicemod",
		label: "Liminal",
		description: "Ambiance etrange, lente, presque vide",
		tags: ["liminal", "dreamcore", "backrooms", "empty", "slow"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/limanal-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric"],
		preferredVisualStyles: ["liminal", "dreamcore"],
		preferredTones: ["serious"],
	},
	{
		id: "bleach-slowed",
		label: "Bleach Slowed",
		description: "Triste, etire, melancolique",
		tags: ["sad", "nostalgic", "melancholic", "slow", "emotive"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/bleach-slowed-reverb-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["mental", "disposable_film"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "swimming-flawed-mangoes",
		label: "Swimming",
		description: "Doux, introspectif, nocturne",
		tags: ["soft", "night", "introspective", "dreamy", "indie"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-swimming-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["pov", "disposable_film", "dreamcore"],
	},
	{
		id: "where-is-my-mind-slowed",
		label: "Where Is My Mind",
		description: "Planant, nostalgique, un peu flou",
		tags: ["nostalgic", "dreamy", "floating", "indie", "slow"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/where-is-my-mind-slowed-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "embodied"],
		preferredVisualStyles: ["dreamcore", "weirdcore", "mental"],
	},
	{
		id: "idea-22",
		label: "Idea 22",
		description: "Neutre, minimal, facile a poser en fond",
		tags: ["neutral", "minimal", "clean", "background"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/idea-22-made-with-Voicemod.mp3",
		preferredCategories: ["knowledge", "transformation"],
		preferredVisualStyles: ["science", "documentary", "construction"],
		preferredTones: ["serious"],
	},
	{
		id: "dramamine-flawed-mangoes",
		label: "Dramamine",
		description: "Indie lent, flottant, sensible",
		tags: ["indie", "dreamy", "soft", "sensitive", "night"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-dramamine-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["dreamcore", "disposable_film", "pov"],
	},
	{
		id: "dont-stop-slowed",
		label: "Don't Stop",
		description: "Rythme doux, un peu retro, plus vivant",
		tags: ["retro", "uplifting", "moving", "y2k", "tempo"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/don%27t-stop-slowed-made-with-Voicemod.mp3",
		preferredCategories: ["transformation", "speculative"],
		preferredVisualStyles: ["ps2", "mashup", "makeover"],
		preferredTones: ["humor", "serious"],
	},
	{
		id: "backrooms-lovely-bastards",
		label: "Backrooms",
		description: "Bizarre, memecore, internet-core",
		tags: ["backrooms", "weirdcore", "meme", "internet", "uncanny"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/backrooms-music-__-lovely-bastards-x-meet-the-frownies-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "speculative"],
		preferredVisualStyles: ["weirdcore", "liminal", "ps2"],
	},
	{
		id: "warm-nights-xori",
		label: "Warm Nights",
		description: "Lofi chaud, detendu, soir d'ete",
		tags: ["lofi", "warm", "summer", "cozy", "night"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/xori---warm-nights-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["disposable_film", "pov", "editorial"],
	},
	{
		id: "temporex-numbers",
		label: "Numbers",
		description: "Intro loop propre, tension douce",
		tags: ["tension", "clean", "intro", "cinematic", "build"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/temporex-numbers-(instrumental-perfect-intro-loop)-made-with-Voicemod.mp3",
		preferredCategories: ["knowledge", "transformation"],
		preferredVisualStyles: ["documentary", "construction", "editorial"],
		preferredTemplates: ["cinema"],
	},
	{
		id: "burning-memory",
		label: "Burning Memory",
		description: "Vintage, fragile, nostalgie lourde",
		tags: ["vintage", "memory", "haunting", "nostalgic", "sad"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/its-just-a-burning-memory-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "embodied"],
		preferredVisualStyles: ["archive_vhs", "disposable_film", "mental"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "aquatic-ambience",
		label: "Aquatic",
		description: "Sous-marin, calme, espace liquide",
		tags: ["water", "pool", "aquatic", "calm", "ambient"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/aquatic-ambience-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric"],
		preferredVisualStyles: ["dreamcore", "liminal"],
	},
	{
		id: "7-weeks-3-days",
		label: "7 Weeks & 3 Days",
		description: "Intro lente, emotive, accroche rapide",
		tags: ["emotive", "hook", "nostalgic", "indie", "dreamy"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/7-weeks-%26-3-days-intro-loop-luigi-version-(slowed)-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "speculative"],
		preferredVisualStyles: ["pov", "what_if", "dreamcore"],
	},
	{
		id: "babydoll",
		label: "Babydoll",
		description: "Alt-pop sombre, suave, un peu nocturne",
		tags: ["alt-pop", "pop", "seductive", "moody", "night"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/babydoll-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["editorial", "mental", "disposable_film"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "hall-of-the-mountain-king",
		label: "Hall of the Mountain King",
		description: "Classique, montee en tension, tres theatral",
		tags: ["classical", "tension", "dramatic", "cinematic", "build"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/in-the-hall-of-the-mountain-king-(classical)-made-with-Voicemod.mp3",
		preferredCategories: ["knowledge", "transformation"],
		preferredVisualStyles: ["historical", "documentary", "construction"],
		preferredTemplates: ["cinema", "educatif"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "just-the-way-you-are",
		label: "Just the Way You Are",
		description: "Doux, romantique, legere nostalgie pop",
		tags: ["romantic", "soft", "pop", "rnb", "warm"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/just-the-way-you-are-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "transformation"],
		preferredVisualStyles: ["pov", "makeover", "editorial"],
		preferredTones: ["serious", "dramatic"],
	},
	{
		id: "matadora",
		label: "Matadora",
		description: "Latino dramatique, nerveux, energique",
		tags: ["latin", "dramatic", "energetic", "rhythmic", "cinematic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/matadora-made-with-Voicemod.mp3",
		preferredCategories: ["transformation", "speculative"],
		preferredVisualStyles: ["makeover", "mashup", "editorial"],
		preferredTemplates: ["cinema"],
		preferredTones: ["dramatic"],
	},
	{
		id: "montagem-supersonic",
		label: "Montagem Supersonic",
		description: "Phonk ralenti, sombre, puissant, tres edit",
		tags: ["phonk", "dark", "bass", "driving", "edit"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/montagem-supersonic-(slowed)-made-with-Voicemod.mp3",
		preferredCategories: ["transformation", "speculative"],
		preferredVisualStyles: ["ps2", "mashup", "before_after"],
		preferredTones: ["dramatic", "humor"],
	},
	{
		id: "lucifers-waltz",
		label: "Lucifer's Waltz",
		description: "Piano et violon sombres, menace elegante",
		tags: ["dark", "evil", "haunting", "violin", "horror"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/scary-dark-and-evil-piano-and-violin-music-lucifers-waltz-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "embodied"],
		preferredVisualStyles: ["analog_horror", "archive_vhs", "mental"],
		preferredTones: ["dramatic"],
	},
	{
		id: "scheming-weasel",
		label: "Scheming Weasel",
		description: "Comique, malicieux, parfait pour un ton leger",
		tags: ["comedy", "playful", "mischief", "light", "sneaky"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/scheming-weasel-faster-(kevin-macleod)-vanoss-gaming-background-made-with-Voicemod.mp3",
		preferredCategories: ["speculative", "transformation"],
		preferredVisualStyles: ["absurd", "mashup", "makeover"],
		preferredTones: ["humor"],
	},
	{
		id: "schizophrenia",
		label: "Schizophrenia",
		description: "Phonk trouble, instable, psychologique",
		tags: ["phonk", "psychological", "dark", "uncanny", "tension"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/schizophrenia-made-with-Voicemod.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["mental", "analog_horror", "weirdcore"],
		preferredTones: ["dramatic"],
	},
	{
		id: "spongebob-background",
		label: "SpongeBob Background",
		description: "Cartoon leger, goofy, immediatement reconnaissable",
		tags: ["cartoon", "goofy", "playful", "ukulele", "bright"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/spongebob-background-music-made-with-Voicemod.mp3",
		preferredCategories: ["speculative", "transformation"],
		preferredVisualStyles: ["absurd", "ps2", "mashup"],
		preferredTones: ["humor"],
	},
	{
		id: "assumptions",
		label: "Assumptions",
		description: "Cinematique, tendu, moderne, montee nette",
		tags: ["cinematic", "tension", "modern", "build", "dramatic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/assumptions-made-with-Voicemod.mp3",
		preferredCategories: ["knowledge", "transformation"],
		preferredVisualStyles: ["documentary", "editorial", "construction"],
		preferredTemplates: ["cinema"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "rock-your-body",
		label: "Rock Your Body",
		description: "Pop dansante, retro, legere, feel-good",
		tags: ["pop", "dance", "retro", "feel-good", "moving"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/rock-your-body-made-with-Voicemod.mp3",
		preferredCategories: ["transformation", "embodied"],
		preferredVisualStyles: ["makeover", "editorial", "pov"],
		preferredTones: ["humor", "serious"],
	},
	{
		id: "stranger-things-kids",
		label: "Stranger Things Kids",
		description: "Synth nostalgique, aventure adolescente, tension douce",
		tags: ["synth", "nostalgic", "adventure", "tension", "retro"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/stranger-things-kids-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "speculative"],
		preferredVisualStyles: ["analog_horror", "archive_vhs", "ps2"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "tiki-tiki",
		label: "Tiki Tiki",
		description: "Tropical ralenti, bizarre, dansant, un peu meme",
		tags: ["tropical", "slowed", "playful", "meme", "odd"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/tiki-tiki-(slowed)-made-with-Voicemod.mp3",
		preferredCategories: ["speculative", "atmospheric"],
		preferredVisualStyles: ["absurd", "weirdcore", "mashup"],
		preferredTones: ["humor", "serious"],
	},
	{
		id: "hi-temporex",
		label: "Hi Temporex",
		description: "Intro moderne, tendue, propre, tres trailer/edit",
		tags: ["tension", "modern", "intro", "edit", "cinematic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/hi-temporex-made-with-Voicemod.mp3",
		preferredCategories: ["knowledge", "transformation"],
		preferredVisualStyles: ["documentary", "editorial", "before_after"],
		preferredTemplates: ["cinema"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "still-life",
		label: "Still Life",
		description: "Calme, contemplatif, minimal, legerement melancolique",
		tags: ["calm", "minimal", "ambient", "contemplative", "melancholic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/still-life-made-with-Voicemod.mp3",
		preferredCategories: ["atmospheric", "embodied"],
		preferredVisualStyles: ["editorial", "dreamcore", "mental"],
		preferredTones: ["serious", "dramatic"],
	},
	{
		id: "experience-ludovico-einaudi",
		label: "Experience",
		description: "Piano cinematic, emotif, montee progressive",
		tags: ["piano", "classical", "cinematic", "emotive", "build"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/ludovico-einaudi-experience-official-visualizer.mp3",
		preferredCategories: ["knowledge", "transformation", "embodied"],
		preferredVisualStyles: ["documentary", "editorial", "pov", "mental"],
		preferredTemplates: ["cinema"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "gigachad-theme-phonk",
		label: "GigaChad Theme",
		description: "Phonk house viral, macho, tres meme, puissant",
		tags: ["phonk", "meme", "energetic", "viral", "bass"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/gigachad-theme-phonk-house-version-g3ox_em.mp3",
		preferredCategories: ["transformation", "speculative"],
		preferredVisualStyles: ["mashup", "before_after", "absurd"],
		preferredTones: ["humor", "dramatic"],
	},
	{
		id: "interworld-metamorphosis",
		label: "Metamorphosis",
		description: "Epic intense, montee dramatique, tres viral boxe/sport",
		tags: ["epic", "cinematic", "intense", "build", "dramatic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/interworld-metamorphosis.mp3",
		preferredCategories: ["transformation", "knowledge"],
		preferredVisualStyles: ["construction", "before_after", "editorial"],
		preferredTemplates: ["cinema"],
		preferredTones: ["dramatic", "serious"],
	},
	{
		id: "snowfall-oneheart-reidenshi",
		label: "Snowfall",
		description: "Slowed reverb, melancolique, doux, viral TikTok",
		tags: ["slowed", "melancholic", "soft", "dreamy", "nostalgic"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/oneheart-x-reidenshi-snowfall.mp3",
		preferredCategories: ["embodied", "atmospheric"],
		preferredVisualStyles: ["disposable_film", "pov", "dreamcore"],
		preferredTones: ["serious", "dramatic"],
	},
	{
		id: "transgender-phonk",
		label: "Transgender",
		description: "Phonk sombre viral, bass lourde, tres meme/edit",
		tags: ["phonk", "meme", "dark", "bass", "viral"],
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/transgender-pendujatt.com.se.mp3",
		preferredCategories: ["speculative", "transformation"],
		preferredVisualStyles: ["absurd", "mashup", "weirdcore"],
		preferredTones: ["humor", "dramatic"],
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
		case "street_interview":
			return "interview";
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
		case "street_interview":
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
	const category = getVisualStyleCategory(normalizedStyle);
	const context = normalizeAmbienceText(
		[
			params.prompt ?? "",
			category ?? "",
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

	if (
		["romance", "romantique", "love", "amour", "date", "crush"].some(
			(keyword) => context.includes(keyword),
		)
	) {
		preferredTags.add("romantic");
		preferredTags.add("soft");
		preferredTags.add("warm");
		preferredTags.add("pop");
	}

	if (
		["meme", "funny", "drole", "absurd", "cartoon", "goofy"].some((keyword) =>
			context.includes(keyword),
		)
	) {
		preferredTags.add("meme");
		preferredTags.add("comedy");
		preferredTags.add("playful");
		preferredTags.add("cartoon");
	}

	if (
		["horror", "creepy", "scary", "dark", "evil", "dread", "anx"].some(
			(keyword) => context.includes(keyword),
		)
	) {
		preferredTags.add("horror");
		preferredTags.add("haunting");
		preferredTags.add("dark");
		preferredTags.add("tension");
	}

	if (
		["phonk", "drift", "edit", "speed", "bass", "car"].some((keyword) =>
			context.includes(keyword),
		)
	) {
		preferredTags.add("phonk");
		preferredTags.add("bass");
		preferredTags.add("driving");
		preferredTags.add("edit");
	}

	if (
		[
			"classique",
			"classical",
			"orchestra",
			"orchestral",
			"theatre",
			"period",
		].some((keyword) => context.includes(keyword))
	) {
		preferredTags.add("classical");
		preferredTags.add("dramatic");
		preferredTags.add("build");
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

	if (category === "knowledge") {
		preferredTags.add("clean");
		preferredTags.add("background");
		preferredTags.add("classical");
	}

	if (category === "transformation") {
		preferredTags.add("build");
		preferredTags.add("energetic");
		preferredTags.add("driving");
	}

	if (category === "speculative") {
		preferredTags.add("meme");
		preferredTags.add("playful");
		preferredTags.add("hook");
	}

	if (category === "embodied") {
		preferredTags.add("emotive");
		preferredTags.add("introspective");
		preferredTags.add("psychological");
	}

	if (category === "atmospheric") {
		preferredTags.add("ambient");
		preferredTags.add("dreamy");
		preferredTags.add("haunting");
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
		let score = track.tags.reduce(
			(total, tag) => total + (preferredTags.has(tag) ? 1 : 0),
			0,
		);

		if (category && track.preferredCategories?.includes(category)) {
			score += 2;
		}

		if (track.preferredVisualStyles?.includes(normalizedStyle)) {
			score += 3;
		}

		if (
			params.template &&
			track.preferredTemplates?.includes(params.template)
		) {
			score += 1;
		}

		if (params.tone && track.preferredTones?.includes(params.tone)) {
			score += 1;
		}

		return { id: track.id, score };
	})
		.filter((track) => track.score > 0)
		.sort((a, b) => b.score - a.score)
		.slice(0, 3)
		.map((track) => track.id);
}
