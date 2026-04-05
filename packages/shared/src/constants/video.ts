import type {
	LegacyVideoVisualStyle,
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
		label: "Animation 3D",
		description: "3D stylisee, formes lisibles, rendu propre et clair",
		example: "Explication visuelle, monde stylise, vulgarisation moderne",
	},
	{
		id: "cinema",
		label: "Realiste",
		description: "Photoréaliste, lumiere dramatique, rendu film",
		example: "Recit immersif, image credible, ambiance premium",
	},
	{
		id: "anime",
		label: "Illustration 2D",
		description: "Illustration 2D dynamique, encrage net, rendu stylise",
		example: "Pop culture, action, affiche illustree, univers gaming",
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

export const LEGACY_VISUAL_STYLE_OPTIONS: {
	id: LegacyVideoVisualStyle;
	label: string;
}[] = [
	{ id: "readable", label: "Lisible" },
	{ id: "cinematic", label: "Cinématique" },
	{ id: "dream", label: "Reve" },
	{ id: "surreal", label: "Surrealiste" },
] as const;

export const VIDEO_VISUAL_STYLE_STYLES: Record<VideoVisualStyle, string> = {
	none: "instantly readable short-form composition, clean focal hierarchy, grounded visual logic, mobile-first clarity",
	what_if:
		"clear alternate-history hook, high-contrast visual premise, immediate divergence from reality, thumbnail-friendly readability",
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
		id: "none",
		label: "Aucune",
		emoji: "✨",
		description: "Pas de vibe imposee, on suit surtout ton brief",
	},
	{
		id: "what_if",
		label: "What If",
		emoji: "🧠",
		description: "Hypothese virale, divergence claire, hook rapide",
	},
	{
		id: "dreamcore",
		label: "Dreamcore",
		emoji: "🌙",
		description: "Reve nostalgique, lieux vides, douceur etrange",
	},
	{
		id: "liminal",
		label: "Liminal",
		emoji: "🚪",
		description: "Espaces de transition vides, silence, malaise calme",
	},
	{
		id: "weirdcore",
		label: "Weirdcore",
		emoji: "🌀",
		description: "Internet bizarre, signaletique absurde, logique cassee",
	},
	{
		id: "analog_horror",
		label: "Analog Horror",
		emoji: "📼",
		description: "VHS, archive sale, menace implicite, tension",
	},
	{
		id: "archive_vhs",
		label: "Archive / VHS",
		emoji: "📺",
		description: "Document retrouve, bande usee, reportage, preuve",
	},
	{
		id: "ps2",
		label: "PS2",
		emoji: "🎮",
		description: "Nostalgie jeu 2000s, low-poly, brouillard numerique",
	},
	{
		id: "disposable_film",
		label: "Disposable Film",
		emoji: "📸",
		description: "Flash brut, photo vecue, grain, souvenir imparfait",
	},
	{
		id: "editorial",
		label: "Editorial",
		emoji: "🧷",
		description: "Mode, lumiere sculptee, image premium tres composee",
	},
];

export function getVibeDefaults(
	visualStyle: VideoVisualStyle | null | undefined,
): Partial<{
	audioMode: VideoAudioMode;
	character: VideoCharacter;
	tone: VideoTone;
}> {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);

	switch (normalizedStyle) {
		case "what_if":
			return {
				audioMode: "narration",
				character: "everyman",
				tone: "serious",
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
		case "what_if":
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
