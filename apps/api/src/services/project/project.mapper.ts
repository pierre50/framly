import { randomUUID } from "node:crypto";
import {
	normalizeNarrativeRole,
	normalizeVideoVisualStyle,
	type Project,
	type ProjectBriefAnalysis,
	type ProjectBriefCameraMode,
	type ProjectBriefEnergy,
	type ProjectBriefFormat,
	type ProjectBriefIntent,
	type ProjectBriefNarrativeDevice,
	type ProjectBriefSubjectType,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectOutputLanguage,
	type PublicationPlatform,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";
import { mapToCamel } from "../../utils/mapping";

const STRUCTURAL_LINE_RE =
	/^(description\s|hook\b|scène?\s*\d|scene\s*\d|personnage|casting\s*bible|character|---)/i;

export function buildProjectTitle(input: string | null | undefined) {
	const lines = (input ?? "")
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean);

	const candidate =
		lines.find(
			(line) => !STRUCTURAL_LINE_RE.test(line) && !line.endsWith(":"),
		) ?? lines[0];

	if (!candidate) return null;
	const normalized = candidate.replace(/\s+/g, " ");
	if (normalized.length <= 80) return normalized;
	const trimmed = normalized.slice(0, 77).trimEnd();
	return `${trimmed}...`;
}

export function mapProjectRecord(data: Record<string, unknown>): Project {
	const mapped = mapToCamel<Record<string, unknown>>(data);
	const language = mapped.language === "en" ? "en" : "fr";
	const outputLanguages = normalizeOutputLanguages(
		mapped.outputLanguages,
		language,
	);
	const casting = Array.isArray(mapped.casting)
		? mapped.casting
				.map((profile) => normalizeCharacterProfile(profile))
				.filter((profile): profile is ProjectCharacterProfile =>
					Boolean(profile),
				)
		: [];
	const continuity = normalizeContinuityBible(
		mapped.continuity,
	) as ProjectContinuityBible | null;

	// Extract raw JSON fields so the returned project exposes only normalized
	// `casting` and `continuity` values.
	// Sync briefAnalysis.visualStyle with the DB visual_style value so the
	// effective style (which the user may have overridden) is always authoritative.
	const {
		visualStyle: dbVisualStyle,
		casting: _cast,
		continuity: _continuity,
		...mappedWithoutStorageFields
	} = mapped;
	const effectiveVisualStyle = normalizeVideoVisualStyle(
		(dbVisualStyle as VideoVisualStyle | null | undefined) ?? "none",
	);
	const rawBriefAnalysis = normalizeProjectBriefAnalysis(mapped.briefAnalysis);
	const briefAnalysis = rawBriefAnalysis
		? { ...rawBriefAnalysis, visualStyle: effectiveVisualStyle }
		: null;

	return {
		...(mappedWithoutStorageFields as unknown as Project),
		character: "none",
		outputLanguages,
		voiceGender: mapped.voiceGender === "female" ? "female" : "male",
		socialHashtags: normalizeSocialHashtags(mapped.socialHashtags),
		youtubeDescription: normalizeYoutubeDescription(mapped.youtubeDescription),
		briefAnalysis,
		casting,
		characterReferenceImages: [],
		continuity,
	};
}

export function normalizeProjectBriefAnalysis(
	value: unknown,
): ProjectBriefAnalysis | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	const raw = value as Record<string, unknown>;
	if (!raw.category || !raw.visualStyle) return null;

	const productionHints =
		raw.productionHints &&
		typeof raw.productionHints === "object" &&
		!Array.isArray(raw.productionHints)
			? (raw.productionHints as Record<string, unknown>)
			: {};
	const productionContract = normalizeProductionContract(
		raw.productionContract,
	);

	return {
		category:
			raw.category === "transformation" ||
			raw.category === "speculative" ||
			raw.category === "embodied" ||
			raw.category === "atmospheric" ||
			raw.category === "interview"
				? raw.category
				: "knowledge",
		visualStyle: normalizeVideoVisualStyle(
			raw.visualStyle as VideoVisualStyle | null | undefined,
		),
		confidence:
			typeof raw.confidence === "number"
				? Math.min(Math.max(raw.confidence, 0), 1)
				: 0.5,
		intent: normalizeEnum<ProjectBriefIntent>(
			raw.intent,
			[
				"explain",
				"transform",
				"interview",
				"story",
				"showcase",
				"meme",
				"atmosphere",
			],
			"explain",
		),
		format: normalizeEnum<ProjectBriefFormat>(
			raw.format,
			[
				"narrated_short",
				"street_interview",
				"pov_discovery",
				"before_after",
				"found_footage",
				"visual_story",
				"vlog",
			],
			"narrated_short",
		),
		cameraMode: normalizeEnum<ProjectBriefCameraMode>(
			raw.cameraMode,
			[
				"third_person",
				"first_person_pov",
				"phone_vlog",
				"fixed_interview",
				"macro_detail",
				"surveillance",
			],
			"third_person",
		),
		narrativeDevice: normalizeEnum<ProjectBriefNarrativeDevice>(
			raw.narrativeDevice,
			[
				"voiceover",
				"direct_address",
				"testimonial",
				"silent_visual",
				"dialogue",
			],
			"voiceover",
		),
		subjectType: normalizeEnum<ProjectBriefSubjectType>(
			raw.subjectType,
			["person", "place", "object", "process", "concept", "product"],
			"concept",
		),
		energy: normalizeEnum<ProjectBriefEnergy>(
			raw.energy,
			["calm", "tense", "fast", "absurd", "premium", "eerie"],
			"calm",
		),
		safetyNotes: Array.isArray(raw.safetyNotes)
			? raw.safetyNotes
					.map((item) => (typeof item === "string" ? item.trim() : ""))
					.filter(Boolean)
					.slice(0, 8)
			: [],
		productionContract,
		productionProfile: normalizeProductionProfile(
			raw.productionProfile,
			productionContract,
		),
		productionHints: {
			likelyNeedsConsistentCharacter:
				productionHints.likelyNeedsConsistentCharacter === true,
			likelyNeedsContinuityBible:
				productionHints.likelyNeedsContinuityBible !== false,
			recommendedAudioMode:
				productionHints.recommendedAudioMode === "none" ? "none" : "narration",
			recommendedTemplate:
				productionHints.recommendedTemplate === "educatif" ||
				productionHints.recommendedTemplate === "anime"
					? productionHints.recommendedTemplate
					: "cinema",
			recommendedTone:
				productionHints.recommendedTone === "humor" ||
				productionHints.recommendedTone === "dramatic"
					? productionHints.recommendedTone
					: "serious",
			recommendedDuration:
				productionHints.recommendedDuration === 15 ||
				productionHints.recommendedDuration === 45 ||
				productionHints.recommendedDuration === 60
					? productionHints.recommendedDuration
					: 30,
			proofMode: (() => {
				const allowed = [
					"contrast",
					"process",
					"accumulation",
					"testimony",
					"atmosphere",
				] as const;
				return typeof productionHints.proofMode === "string" &&
					allowed.includes(
						productionHints.proofMode as (typeof allowed)[number],
					)
					? (productionHints.proofMode as (typeof allowed)[number])
					: null;
			})(),
		},
	};
}

function normalizeProductionProfile(
	value: unknown,
	contract: ProjectBriefAnalysis["productionContract"],
): ProjectBriefAnalysis["productionProfile"] {
	const raw =
		value && typeof value === "object" && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: {};
	const rawCadence =
		raw.sceneCadence &&
		typeof raw.sceneCadence === "object" &&
		!Array.isArray(raw.sceneCadence)
			? (raw.sceneCadence as Record<string, unknown>)
			: {};
	const targetSceneCount = normalizeSceneCount(rawCadence.targetSceneCount);
	const targetSceneCountsByDuration = normalizeSceneCountsByDuration(
		rawCadence.targetSceneCountsByDuration,
	);
	const preferredDurations = Array.isArray(rawCadence.preferredDurations)
		? rawCadence.preferredDurations
				.filter(
					(duration): duration is 3 | 5 | 7 | 10 =>
						duration === 3 ||
						duration === 5 ||
						duration === 7 ||
						duration === 10,
				)
				.slice(0, 4)
		: [];

	return {
		formatGrammar:
			typeof raw.formatGrammar === "string" ? raw.formatGrammar.trim() : "",
		cameraGrammar: normalizeStringList(raw.cameraGrammar, 8),
		sceneCadence: {
			targetSceneCount,
			targetSceneCountsByDuration,
			preferredDurations,
		},
		narrationGrammar: normalizeStringList(
			raw.narrationGrammar,
			8,
			contract.narrationRules,
		),
		imageGrammar: normalizeStringList(
			raw.imageGrammar,
			8,
			contract.imagePromptRules,
		),
		videoGrammar: normalizeStringList(
			raw.videoGrammar,
			8,
			contract.videoPromptRules,
		),
		forbiddenRules: normalizeStringList(
			raw.forbiddenRules,
			8,
			contract.negativeRules,
		),
		aestheticStyle: (() => {
			const s =
				typeof raw.aestheticStyle === "string" ? raw.aestheticStyle : null;
			if (!s || s === "none") return null;
			const allowed: string[] = [
				"historical",
				"science",
				"documentary",
				"construction",
				"before_after",
				"restoration",
				"makeover",
				"what_if",
				"mashup",
				"absurd",
				"body",
				"mental",
				"pov",
				"dreamcore",
				"liminal",
				"weirdcore",
				"analog_horror",
				"archive_vhs",
				"ps2",
				"disposable_film",
				"street_interview",
				"editorial",
				"none",
			];
			return allowed.includes(s)
				? (s as ProjectBriefAnalysis["productionProfile"]["aestheticStyle"])
				: null;
		})(),
	};
}

function normalizeProductionContract(
	value: unknown,
): ProjectBriefAnalysis["productionContract"] {
	const raw =
		value && typeof value === "object" && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: {};
	return {
		bibleRules: normalizeStringList(raw.bibleRules, 8),
		storyboardRules: normalizeStringList(raw.storyboardRules, 8),
		narrationRules: normalizeStringList(raw.narrationRules, 8),
		imagePromptRules: normalizeStringList(raw.imagePromptRules, 8),
		videoPromptRules: normalizeStringList(raw.videoPromptRules, 8),
		negativeRules: normalizeStringList(raw.negativeRules, 8),
	};
}

function normalizeStringList(
	value: unknown,
	limit: number,
	fallback: string[] = [],
): string[] {
	const source = Array.isArray(value) ? value : fallback;
	return source
		.map((item) => (typeof item === "string" ? item.trim() : ""))
		.filter(Boolean)
		.slice(0, limit);
}

function normalizeSceneCount(value: unknown): number | null {
	return typeof value === "number" &&
		Number.isInteger(value) &&
		value >= 1 &&
		value <= 10
		? value
		: null;
}

function normalizeSceneCountsByDuration(
	value: unknown,
): Partial<Record<TargetDurationOption, number>> {
	const raw =
		value && typeof value === "object" && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: {};
	const result: Partial<Record<TargetDurationOption, number>> = {};
	for (const duration of [15, 30, 45, 60] as const) {
		const count = normalizeSceneCount(raw[String(duration)]);
		if (count) result[duration] = count;
	}
	return result;
}

function normalizeEnum<T extends string>(
	value: unknown,
	allowed: readonly T[],
	fallback: T,
): T {
	return typeof value === "string" && allowed.includes(value as T)
		? (value as T)
		: fallback;
}

export function normalizeOutputLanguages(
	value: unknown,
	sourceLanguage: ProjectOutputLanguage = "fr",
): ProjectOutputLanguage[] {
	const rawLanguages = Array.isArray(value) ? value : [sourceLanguage];
	const languages = rawLanguages.filter(
		(language): language is ProjectOutputLanguage =>
			language === "fr" || language === "en",
	);
	if (languages.length === 0) {
		return [sourceLanguage];
	}
	return Array.from(new Set(languages));
}

export function normalizeSocialHashtags(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item) =>
			typeof item === "string"
				? item
						.trim()
						.replace(/^#+/, "")
						.normalize("NFD")
						.replace(/[\u0300-\u036f]/g, "")
						.replace(/[^a-zA-Z0-9_]+/g, "")
						.toLowerCase()
				: "",
		)
		.filter(Boolean)
		.map((item) => `#${item}`)
		.filter((item, index, array) => array.indexOf(item) === index)
		.slice(0, 12);
}

export function normalizeYoutubeDescription(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const cleaned = value.trim().replace(/\s+/g, " ");
	return cleaned.length ? cleaned.slice(0, 5000) : null;
}

export function normalizeStoryboardScenes(
	storyboardScenes: StoryboardSceneBrief[],
): StoryboardSceneBrief[] {
	return storyboardScenes
		.map((scene, index) => ({
			id: scene.id ?? randomUUID(),
			order: index + 1,
			duration: scene.duration,
			brief: scene.brief.trim().replace(/\s+/g, " "),
			characterIds:
				scene.characterIds?.filter(Boolean).slice(0, 8) || undefined,
			narrativeRole: normalizeNarrativeRole(scene.narrativeRole) || undefined,
			userBeat: scene.userBeat?.trim().replace(/\s+/g, " ") || undefined,
			visualBeat: scene.visualBeat?.trim().replace(/\s+/g, " ") || undefined,
			reveal: scene.reveal?.trim().replace(/\s+/g, " ") || undefined,
			mustPreserve:
				scene.mustPreserve
					?.map((item) => item.trim().replace(/\s+/g, " "))
					.filter(Boolean)
					.slice(0, 8) || undefined,
			forbidden:
				scene.forbidden
					?.map((item) => item.trim().replace(/\s+/g, " "))
					.filter(Boolean)
					.slice(0, 8) || undefined,
		}))
		.filter((scene) => scene.brief.length > 0)
		.slice(0, 10);
}

export function extractPublicationExternalId(
	platform: PublicationPlatform,
	url: string,
): string | null {
	try {
		const parsedUrl = new URL(url);

		if (platform === "youtube" || platform === "youtube_short") {
			if (parsedUrl.hostname.includes("youtu.be")) {
				return parsedUrl.pathname.split("/").filter(Boolean)[0] ?? null;
			}
			if (parsedUrl.hostname.includes("youtube.com")) {
				const shortsId = parsedUrl.pathname.match(/\/shorts\/([^/?]+)/)?.[1];
				if (shortsId) return shortsId;
				return parsedUrl.searchParams.get("v");
			}
		}

		if (platform === "tiktok") {
			return parsedUrl.pathname.split("/").filter(Boolean).at(-1) ?? null;
		}
	} catch {
		return null;
	}

	return null;
}
