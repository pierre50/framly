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
	type VideoVisualStyle,
} from "@framly/shared";
import { mapToCamel } from "../../utils/mapping";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";

const STRUCTURAL_LINE_RE =
	/^(description\s|hook\b|scène?\s*\d|scene\s*\d|personnage|cast\s*bible|character|---)/i;

export function buildProjectTitle(input: string | null | undefined) {
	const lines = (input ?? "")
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean);

	const candidate = lines.find(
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
	const cast = Array.isArray(mapped.cast)
		? mapped.cast
				.map((profile) => normalizeCharacterProfile(profile))
				.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
		: [];
	const continuity = normalizeContinuityBible(
		mapped.continuity,
	) as ProjectContinuityBible | null;

	// Extract raw JSON fields so the returned project exposes only normalized
	// `cast` and `continuity` values.
	// Sync briefAnalysis.visualStyle with the DB visual_style value so the
	// effective style (which the user may have overridden) is always authoritative.
	const {
		visualStyle: dbVisualStyle,
		cast: _cast,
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
		briefAnalysis,
		cast,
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

	return {
		category:
			raw.category === "transformation" ||
			raw.category === "speculative" ||
			raw.category === "embodied" ||
			raw.category === "atmospheric" ||
			raw.category === "interview"
				? raw.category
				: "knowledge",
		visualStyle: normalizeVideoVisualStyle(raw.visualStyle as VideoVisualStyle | null | undefined),
		confidence:
			typeof raw.confidence === "number"
				? Math.min(Math.max(raw.confidence, 0), 1)
				: 0.5,
		intent: normalizeEnum<ProjectBriefIntent>(raw.intent, [
			"explain",
			"transform",
			"interview",
			"story",
			"showcase",
			"meme",
			"atmosphere",
		], "explain"),
		format: normalizeEnum<ProjectBriefFormat>(raw.format, [
			"narrated_short",
			"street_interview",
			"pov_discovery",
			"before_after",
			"found_footage",
			"visual_story",
			"vlog",
		], "narrated_short"),
		cameraMode: normalizeEnum<ProjectBriefCameraMode>(raw.cameraMode, [
			"third_person",
			"first_person_pov",
			"phone_vlog",
			"fixed_interview",
			"macro_detail",
			"surveillance",
		], "third_person"),
		narrativeDevice: normalizeEnum<ProjectBriefNarrativeDevice>(
			raw.narrativeDevice,
			["voiceover", "direct_address", "testimonial", "silent_visual", "dialogue"],
			"voiceover",
		),
		subjectType: normalizeEnum<ProjectBriefSubjectType>(raw.subjectType, [
			"person",
			"place",
			"object",
			"process",
			"concept",
			"product",
		], "concept"),
		energy: normalizeEnum<ProjectBriefEnergy>(raw.energy, [
			"calm",
			"tense",
			"fast",
			"absurd",
			"premium",
			"eerie",
		], "calm"),
		safetyNotes: Array.isArray(raw.safetyNotes)
			? raw.safetyNotes
					.map((item) => (typeof item === "string" ? item.trim() : ""))
					.filter(Boolean)
					.slice(0, 8)
			: [],
		productionContract: normalizeProductionContract(raw.productionContract),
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
			recommendedDuration:
				productionHints.recommendedDuration === 15 ||
				productionHints.recommendedDuration === 45 ||
				productionHints.recommendedDuration === 60
					? productionHints.recommendedDuration
					: 30,
		},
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

function normalizeStringList(value: unknown, limit: number): string[] {
	return Array.isArray(value)
		? value
				.map((item) => (typeof item === "string" ? item.trim() : ""))
				.filter(Boolean)
				.slice(0, limit)
		: [];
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

export function normalizeStoryboardScenes(
	storyboardScenes: StoryboardSceneBrief[],
): StoryboardSceneBrief[] {
	return storyboardScenes
		.map((scene, index) => ({
			id: scene.id ?? randomUUID(),
			order: index + 1,
			duration: scene.duration,
			brief: scene.brief.trim().replace(/\s+/g, " "),
			characterIds: scene.characterIds?.filter(Boolean).slice(0, 8) || undefined,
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
