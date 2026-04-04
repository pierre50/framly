import type { VideoCharacter, VideoTemplate } from "../types/video.js";

export const SCENE_COUNT_OPTIONS = [3, 4, 5, 6, 7] as const;
export const SCENE_DURATION_OPTIONS = [5, 7, 10] as const;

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
		description: "Personnage 3D cartoon, décors colorés",
		example: "What If, Histoire, Science",
	},
	{
		id: "cinema",
		label: "Cinéma",
		description: "Photoréaliste, couleurs désaturées",
		example: "Storytelling, Drama",
	},
	{
		id: "anime",
		label: "Anime",
		description: "Illustration japonaise, traits nets",
		example: "Pop culture, Gaming",
	},
];

export const VIDEO_STEPS = [
	"Prompt",
	"Scènes",
	"Voix",
	"Images",
	"Vidéos",
	"Assemblage",
] as const;
