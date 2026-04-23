import { randomUUID } from "node:crypto";
import {
	normalizeNarrativeRole,
	type Project,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectOutputLanguage,
	type PublicationPlatform,
	type StoryboardSceneBrief,
} from "@framly/shared";
import { mapToCamel } from "../../utils/mapping";
import {
	normalizeCharacterProfile,
	normalizeContinuityBible,
} from "../../ai/project/bible/projectBibleNormalization";

export function buildProjectTitle(input: string | null | undefined) {
	const normalized = (input ?? "")
		.split(/\r?\n/)
		.map((line) => line.trim())
		.find(Boolean)
		?.replace(/\s+/g, " ");
	if (!normalized) return null;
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
	const cast = Array.isArray(mapped.castBible)
		? mapped.castBible
				.map((profile) => normalizeCharacterProfile(profile))
				.filter((profile): profile is ProjectCharacterProfile => Boolean(profile))
		: [];
	const continuity = normalizeContinuityBible(
		mapped.continuityBible,
	) as ProjectContinuityBible | null;

	return {
		...(mapped as unknown as Project),
		character: "none",
		outputLanguages,
		voiceGender: mapped.voiceGender === "female" ? "female" : "male",
		socialHashtags: normalizeSocialHashtags(mapped.socialHashtags),
		cast,
		continuity,
	};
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
