import type { VideoVisualStyle } from "@framly/shared";
import type { CanonicalVisualStyle } from "./decomposeRules";
import { detectTransformProfile } from "./transformProfiles";

interface SceneLike {
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
}

const GENERIC_NARRATION_PATTERNS = [
	/\bvoici l['’]idee cle\b/i,
	/\bcette etape developpe\b/i,
	/\bau final\b/i,
	/\bthe key idea\b/i,
	/\bthis step develops\b/i,
	/\bthe first scene\b/i,
];

const DOCUMENTARY_VAGUE_NARRATION_PATTERNS = [
	/\bchaque point de couture raconte une histoire\b/i,
	/\binvestissent leur passion\b/i,
	/\bdeviennent des extensions de leurs mains\b/i,
	/\bbeaute calme\b/i,
	/\bapaise l['’]?esprit\b/i,
	/\btrésor fait main\b/i,
	/\bobsession calme\b/i,
];

const DOCUMENTARY_HISTORICAL_CONTAMINATION_PATTERNS = [
	/\bhistorically grounded\b/i,
	/\bexact era\b/i,
	/\banachronistic styling\b/i,
	/\blate roman empire\b/i,
	/\bimperial standards\b/i,
	/\blegionaries\b/i,
];

const DOCUMENTARY_CONCRETE_SIGNAL_PATTERN =
	/\b(main|hand|hands|tool|tools|paper|pages|thread|needle|binding|journal|notebook|cover|spine|glue|leather|cloth|workbench|workshop|press|fold|stitch|sew|sewing|cut|trim|waxed|bone folder|grain|texture|material|process|proof|real|atelier|outil|outils|papier|pages|fil|aiguille|reliure|carnet|couverture|dos|colle|cuir|tissu|établi|atelier|presse|plier|coudre|couture|tranche|matière|matières|geste|gestes|texture)\b/i;

const SCIENCE_CONCRETE_SIGNAL_PATTERN =
	/\b(mechanism|reaction|symptom|pressure|temperature|cell|cells|nerve|brain|heart|lung|hormone|bacteria|virus|chemical|electric|signal|pulse|muscle|organ|digestion|oxygen|blood flow|inflammation|cause|effect|process|mécanisme|réaction|sympt[oô]me|pression|température|cellule|cellules|nerf|cerveau|coeur|cœur|poumon|hormone|bactérie|virus|chimique|signal|pouls|muscle|organe|digestion|oxygène|inflammation|cause|effet|processus)\b/i;

const SCIENCE_VAGUE_NARRATION_PATTERNS = [
	/\ble corps réagit\b/i,
	/\bc'est fascinant\b/i,
	/\bla science explique\b/i,
];

const DREAMCORE_SIGNAL_PATTERN =
	/\b(dream|dreamlike|nostalgic|nostalgia|pastel|soft light|washed light|empty school|empty pool|memory|souvenir|rêve|nostalgie|pastel|lumi[èe]re douce|souvenir|vide|calme étrange)\b/i;

const LIMINAL_SIGNAL_PATTERN =
	/\b(corridor|hallway|lobby|mall|school|stairwell|hotel|poolroom|fluorescent|transitional|empty architecture|couloir|hall|centre commercial|école|escalier|h[oô]tel|lumi[èe]re fluorescente|architecture vide|transition)\b/i;

const WEIRDCORE_SIGNAL_PATTERN =
	/\b(signage|sign|sticker|smiley|toy|wrong rule|broken logic|childlike|uncanny text|signalétique|panneau|pancarte|jouet|logique cassée|texte étrange|enfantin)\b/i;

const ANALOG_HORROR_SIGNAL_PATTERN =
	/\b(surveillance|vhs|broadcast|warning|emergency|recording|signal loss|static|cctv|archive|surveillance|alerte|urgence|enregistrement|interférence|parasite|caméra)\b/i;

const ARCHIVE_VHS_SIGNAL_PATTERN =
	/\b(archive|archival|recovered|footage|broadcast|timestamp|tape|recording|vhs|documentary wear|archive|bande|cassette|horodatage|document retrouvé|enregistrement)\b/i;

const PS2_SIGNAL_PATTERN =
	/\b(ps2|low-poly|fog|level|retro game|game-space|polygon|texture|ps2|low poly|brouillard|niveau|jeu rétro|espace de jeu|polygone)\b/i;

const DISPOSABLE_FILM_SIGNAL_PATTERN =
	/\b(flash|grain|candid|memory|snapshot|overexposed|nightlife|lived-in|flash|grain|cliché|souvenir|surexposé|nocturne|vécu)\b/i;

const EDITORIAL_SIGNAL_PATTERN =
	/\b(editorial|fashion|silhouette|styled|sculpted light|campaign|pose|garment|luxury|premium|éditorial|mode|silhouette|stylisé|lumière sculptée|campagne|pose|vêtement|luxe|premium)\b/i;

const ATMOSPHERE_HUMAN_OVERLOAD_PATTERN =
	/\b(crowd|crowded|group of people|audience|busy street|foule|groupe de personnes|rue bondée)\b/i;

const EDITORIAL_CONFLICT_PATTERN =
	/\b(vhs|broadcast|surveillance|low-poly|ps2|cctv|recovered tape|signal loss|static)\b/i;

export function normalizeSceneNarration(text?: string | null): string | null {
	const cleaned = text
		?.trim()
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1");

	if (!cleaned) return null;
	if (GENERIC_NARRATION_PATTERNS.some((pattern) => pattern.test(cleaned))) {
		return null;
	}

	return cleaned;
}

function isThinImagePrompt(prompt?: string | null): boolean {
	const cleaned = prompt?.trim();
	if (!cleaned) return true;
	return cleaned.split(/\s+/).filter(Boolean).length < 18;
}

function hasWeakTransformVideoPrompt(videoPrompt: string): boolean {
	return [
		"absurd context",
		"emptiness",
		"subject stares",
		"turns away",
		"unblinking",
		"static shot",
	].some((token) => videoPrompt.includes(token));
}

function violatesTransformLexicon(
	profile: ReturnType<typeof detectTransformProfile>,
	text: string,
): boolean {
	switch (profile) {
		case "pool":
			return !/\b(pool|piscine|excavator|excavation|pit|rebar|formwork|plumbing|shell|coping|deck|water|backyard|terrassement)\b/i.test(
				text,
			);
		case "interior_room":
			return !/\b(room|bedroom|chambre|wall|floor|trim|paint|window|lighting|furnishing|renovation)\b/i.test(
				text,
			);
		case "kitchen":
			return !/\b(kitchen|cuisine|cabinet|countertop|backsplash|appliance|island|sink)\b/i.test(
				text,
			);
		case "bathroom":
			return !/\b(bathroom|salle de bain|tile|shower|vanity|fixture|waterproof|mirror)\b/i.test(
				text,
			);
		case "generic_build":
		default:
			return !/\b(build|renovation|chantier|materials|tools|transformation|construction)\b/i.test(
				text,
			);
	}
}

export function violatesTypeQuality(
	visualStyle: CanonicalVisualStyle,
	scene: SceneLike | undefined,
): boolean {
	const imagePrompt = scene?.imagePrompt?.toLowerCase() ?? "";
	const narration = scene?.narration?.toLowerCase() ?? "";
	const videoPrompt = scene?.videoPrompt?.toLowerCase() ?? "";

	if (!scene) return true;
	if (!normalizeSceneNarration(scene.narration)) return true;
	if (isThinImagePrompt(scene.imagePrompt)) return true;

	switch (visualStyle) {
		case "construction":
		case "before_after":
		case "restoration":
		case "makeover": {
			const profile = detectTransformProfile(
				`${scene.narration ?? ""} ${scene.imagePrompt ?? ""}`,
			);
			return (
				[
					"liminal",
					"dreamcore",
					"impossible staircase",
					"empty indoor swimming pool",
				].some((token) => imagePrompt.includes(token)) ||
				hasWeakTransformVideoPrompt(videoPrompt) ||
				violatesTransformLexicon(
					profile,
					`${narration} ${imagePrompt} ${videoPrompt}`,
				)
			);
		}
		case "historical":
			return (
				["fantasy", "epic ancient", "mythic"].some((token) =>
					imagePrompt.includes(token),
				) ||
				!/\b(rome|romain|empire|odoacre|augustule|senat|frontiere)\b/i.test(
					`${narration} ${imagePrompt}`,
				)
			);
		case "documentary":
			return (
				DOCUMENTARY_HISTORICAL_CONTAMINATION_PATTERNS.some((pattern) =>
					pattern.test(`${scene.imagePrompt ?? ""} ${scene.videoPrompt ?? ""}`),
				) ||
				DOCUMENTARY_VAGUE_NARRATION_PATTERNS.some((pattern) =>
					pattern.test(scene.narration ?? ""),
				) ||
				!DOCUMENTARY_CONCRETE_SIGNAL_PATTERN.test(
					`${narration} ${imagePrompt} ${videoPrompt}`,
				)
			);
		case "science":
			return (
				SCIENCE_VAGUE_NARRATION_PATTERNS.some((pattern) =>
					pattern.test(scene.narration ?? ""),
				) ||
				!SCIENCE_CONCRETE_SIGNAL_PATTERN.test(
					`${narration} ${imagePrompt} ${videoPrompt}`,
				)
			);
		case "body":
		case "mental":
		case "pov":
			return !/\b(corps|body|sensation|symptome|vision|souffle|faim|vertige|peur|pression|respiration|fatigue|solitude|hallucination|pulse|heartbeat)\b/i.test(
				`${narration} ${imagePrompt}`,
			);
		case "dreamcore":
			return (
				ATMOSPHERE_HUMAN_OVERLOAD_PATTERN.test(`${narration} ${imagePrompt}`) ||
				!DREAMCORE_SIGNAL_PATTERN.test(`${narration} ${imagePrompt} ${videoPrompt}`)
			);
		case "liminal":
			return (
				ATMOSPHERE_HUMAN_OVERLOAD_PATTERN.test(`${narration} ${imagePrompt}`) ||
				!LIMINAL_SIGNAL_PATTERN.test(`${narration} ${imagePrompt} ${videoPrompt}`)
			);
		case "weirdcore":
			return !WEIRDCORE_SIGNAL_PATTERN.test(
				`${narration} ${imagePrompt} ${videoPrompt}`,
			);
		case "analog_horror":
			return !ANALOG_HORROR_SIGNAL_PATTERN.test(
				`${narration} ${imagePrompt} ${videoPrompt}`,
			);
		case "archive_vhs":
			return !ARCHIVE_VHS_SIGNAL_PATTERN.test(
				`${narration} ${imagePrompt} ${videoPrompt}`,
			);
		case "ps2":
			return !PS2_SIGNAL_PATTERN.test(
				`${narration} ${imagePrompt} ${videoPrompt}`,
			);
		case "disposable_film":
			return !DISPOSABLE_FILM_SIGNAL_PATTERN.test(
				`${narration} ${imagePrompt} ${videoPrompt}`,
			);
		case "editorial":
			return (
				EDITORIAL_CONFLICT_PATTERN.test(`${imagePrompt} ${videoPrompt}`) ||
				!EDITORIAL_SIGNAL_PATTERN.test(`${narration} ${imagePrompt} ${videoPrompt}`)
			);
		default:
			return false;
	}
}

export function normalizeCanonicalVisualStyle(
	visualStyle: VideoVisualStyle,
): CanonicalVisualStyle {
	switch (visualStyle) {
		case "readable":
		case "cinematic":
		case "dream":
		case "surreal":
			return "none";
		default:
			return visualStyle;
	}
}
