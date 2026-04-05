import type {
	VideoAudioMode,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "../types/video.js";

export const SCENE_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
export const SCENE_DURATION_OPTIONS = [5, 7, 10] as const;
export const TARGET_DURATION_OPTIONS = [15, 30, 45, 60] as const;

export const CHARACTER_OPTIONS: {
	id: VideoCharacter;
	label: string;
	emoji: string;
	description: string;
}[] = [
	{ id: "none", label: "Aucun", emoji: "🎬", description: "Visuel conceptuel" },
	{
		id: "everyman",
		label: "Homme lambda",
		emoji: "👤",
		description: "Personnage moderne",
	},
	{
		id: "skeleton",
		label: "Squelette",
		emoji: "💀",
		description: "Macabre & fun",
	},
	{ id: "napoleon", label: "Napoléon", emoji: "👑", description: "Historique" },
	{ id: "samurai", label: "Samouraï", emoji: "⚔️", description: "Action" },
	{
		id: "scientist",
		label: "Scientifique",
		emoji: "🔬",
		description: "Éducatif",
	},
	{
		id: "astronaut",
		label: "Astronaute",
		emoji: "🚀",
		description: "Futuriste",
	},
	{ id: "knight", label: "Chevalier", emoji: "🛡️", description: "Médiéval" },
];

export const TEMPLATE_META: {
	id: VideoTemplate;
	label: string;
	description: string;
	example: string;
}[] = [
	{
		id: "educatif",
		label: "Éducatif",
		description: "3D stylisee, personnage expressif, couleurs vives",
		example: "Vulgarisation, histoire expliquee, science visuelle",
	},
	{
		id: "cinema",
		label: "Cinéma",
		description: "Realiste, lumiere dramatique, rendu film",
		example: "Recit dramatique, tension, narration immersive",
	},
	{
		id: "anime",
		label: "Anime",
		description: "Illustration anime dynamique, encrage net",
		example: "Pop culture, action, univers gaming",
	},
];

export const VIDEO_TEMPLATE_STYLES: Record<VideoTemplate, string> = {
	educatif:
		"stylized 3D animation, bold readable shapes, expressive character acting, bright controlled color palette, clean materials, high subject clarity",
	cinema:
		"photorealistic cinematic frame, dramatic natural lighting, grounded textures, strong foreground subject, restrained color grading, realistic depth",
	anime:
		"dynamic anime illustration, crisp linework, cel shading, graphic contrast, expressive poses, clear focal subject, energetic composition",
};

export const VIDEO_VISUAL_STYLE_STYLES: Record<VideoVisualStyle, string> = {
	readable:
		"instantly readable short-form composition, clean focal hierarchy, grounded visual logic, mobile-first clarity",
	cinematic:
		"atmospheric cinematic mood, richer texture, dramatic depth, elegant composition, premium visual polish",
	dream:
		"dreamlike atmosphere, soft haze, poetic surrealism, floating details, gently unreal visual logic, hypnotic beauty",
	surreal:
		"uncanny surrealism, impossible scale, distorted architecture, symbolic imagery, strange but cohesive dream logic",
};

export const VIDEO_STEPS = [
	"Prompt",
	"Scenes",
	"Images",
	"Videos",
	"Assemblage",
] as const;

export const VIDEO_GENERATION_CANCEL_REQUESTED =
	"__video_generation_cancel_requested__";

export const TONE_OPTIONS: {
	id: VideoTone;
	label: string;
	emoji: string;
	description: string;
}[] = [
	{
		id: "humor",
		label: "Humour",
		emoji: "😂",
		description: "Absurde, moderne, décalé",
	},
	{
		id: "serious",
		label: "Sérieux",
		emoji: "📚",
		description: "Factuel, historique, sans blague",
	},
	{
		id: "dramatic",
		label: "Dramatique",
		emoji: "🔥",
		description: "Intense, narratif, cinématographique",
	},
];

export const VISUAL_STYLE_OPTIONS: {
	id: VideoVisualStyle;
	label: string;
	emoji: string;
	description: string;
}[] = [
	{
		id: "readable",
		label: "Lisible",
		emoji: "📱",
		description: "Clair, direct, parfait pour les shorts",
	},
	{
		id: "cinematic",
		label: "Cinématique",
		emoji: "🎥",
		description: "Plus riche, plus film, plus dramatique",
	},
	{
		id: "dream",
		label: "Reve",
		emoji: "🌙",
		description: "Onirique, flottant, poetique",
	},
	{
		id: "surreal",
		label: "Surrealiste",
		emoji: "🌀",
		description: "Bizarre, symbolique, impossible",
	},
];

export const AUDIO_MODE_OPTIONS: {
	id: VideoAudioMode;
	label: string;
	emoji: string;
	description: string;
}[] = [
	{
		id: "narration",
		label: "Narration",
		emoji: "🎙️",
		description: "Voix off generee scene par scene",
	},
	{
		id: "none",
		label: "Sans narration",
		emoji: "🔇",
		description: "Pas de voix off, plus adapte aux videos visuelles",
	},
];

export const AMBIENCE_TRACKS = [
	{
		id: "limanal-voicemod",
		label: "Liminal",
		description: "Ambiance etrange, lente, presque vide",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/limanal-made-with-Voicemod.mp3",
	},
	{
		id: "bleach-slowed",
		label: "Bleach Slowed",
		description: "Triste, etire, melancolique",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/bleach-slowed-reverb-made-with-Voicemod.mp3",
	},
	{
		id: "swimming-flawed-mangoes",
		label: "Swimming",
		description: "Doux, introspectif, nocturne",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-swimming-made-with-Voicemod.mp3",
	},
	{
		id: "where-is-my-mind-slowed",
		label: "Where Is My Mind",
		description: "Planant, nostalgique, un peu flou",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/where-is-my-mind-slowed-made-with-Voicemod.mp3",
	},
	{
		id: "idea-22",
		label: "Idea 22",
		description: "Neutre, minimal, facile a poser en fond",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/idea-22-made-with-Voicemod.mp3",
	},
	{
		id: "dramamine-flawed-mangoes",
		label: "Dramamine",
		description: "Indie lent, flottant, sensible",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/flawed-mangoes-dramamine-made-with-Voicemod.mp3",
	},
	{
		id: "dont-stop-slowed",
		label: "Don't Stop",
		description: "Rythme doux, un peu retro, plus vivant",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/don%27t-stop-slowed-made-with-Voicemod.mp3",
	},
	{
		id: "backrooms-lovely-bastards",
		label: "Backrooms",
		description: "Bizarre, memecore, internet-core",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/backrooms-music-__-lovely-bastards-x-meet-the-frownies-made-with-Voicemod.mp3",
	},
	{
		id: "warm-nights-xori",
		label: "Warm Nights",
		description: "Lofi chaud, detendu, soir d'ete",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/xori---warm-nights-made-with-Voicemod.mp3",
	},
	{
		id: "temporex-numbers",
		label: "Numbers",
		description: "Intro loop propre, tension douce",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/temporex-numbers-(instrumental-perfect-intro-loop)-made-with-Voicemod.mp3",
	},
	{
		id: "burning-memory",
		label: "Burning Memory",
		description: "Vintage, fragile, nostalgie lourde",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/its-just-a-burning-memory-made-with-Voicemod.mp3",
	},
	{
		id: "aquatic-ambience",
		label: "Aquatic",
		description: "Sous-marin, calme, espace liquide",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/aquatic-ambience-made-with-Voicemod.mp3",
	},
	{
		id: "7-weeks-3-days",
		label: "7 Weeks & 3 Days",
		description: "Intro lente, emotive, accroche rapide",
		url: "https://rmapdzwlgsojlwddomfl.supabase.co/storage/v1/object/public/ambiences/7-weeks-%26-3-days-intro-loop-luigi-version-(slowed)-made-with-Voicemod.mp3",
	},
] as const;

export function getAmbienceTrackById(trackId: string | null | undefined) {
	if (!trackId) return null;
	return AMBIENCE_TRACKS.find((track) => track.id === trackId) ?? null;
}
