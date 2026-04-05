import type {
	VideoCharacter,
	VideoTemplate,
	VideoTone,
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

export const VIDEO_STEPS = [
	"Prompt",
	"Scenes & voix",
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
