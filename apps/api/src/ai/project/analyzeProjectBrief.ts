import {
	getVisualStyleCategory,
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectLanguage,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import { tryParseJson } from "./decompose/helpers";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "./textGeneration";
import { isFakeMode } from "./decompose/fakeData";

const VISUAL_STYLES: readonly VideoVisualStyle[] = [
	"none",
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
];

interface RawBriefAnalysis {
	visualStyle?: string;
	confidence?: number;
	intent?: string;
	format?: string;
	cameraMode?: string;
	narrativeDevice?: string;
	subjectType?: string;
	energy?: string;
	safetyNotes?: unknown;
	productionHints?: {
		likelyNeedsConsistentCharacter?: unknown;
		likelyNeedsContinuityBible?: unknown;
		recommendedAudioMode?: unknown;
		recommendedTemplate?: unknown;
		recommendedDuration?: unknown;
	};
}

export async function analyzeProjectBrief(params: {
	prompt: string;
	language: ProjectLanguage;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	fakeData?: string;
	traceGroupId: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}): Promise<ProjectBriefAnalysis> {
	if (isFakeMode(params.fakeData)) {
		return buildFallbackBriefAnalysis(params.prompt);
	}

	const systemPrompt = `You classify short-form AI video briefs for Framly.
Return ONLY valid JSON.

Choose exactly one visualStyle from:
${VISUAL_STYLES.join(", ")}

Rules:
- visualStyle is the existing internal routing style. Pick the closest useful one.
- If the user asks for a street interview, micro-trottoir, stranger answering a question, or interviewee speaking to an off-camera interviewer, pick street_interview.
- If the user says POV or first-person, prefer visualStyle pov unless another aesthetic is more important; still set cameraMode first_person_pov.
- If the user asks for vlog, talking-to-camera, day in my life, follow me, handheld creator footage, set format vlog and cameraMode phone_vlog. For now pick the closest visualStyle, usually documentary, disposable_film, pov, or none.
- Do not invent unsafe content. Put any safety concern in safetyNotes.
- category is derived server-side from visualStyle, so do not return category.

JSON shape:
{
  "visualStyle": "science",
  "confidence": 0.82,
  "intent": "explain" | "transform" | "interview" | "story" | "showcase" | "meme" | "atmosphere",
  "format": "narrated_short" | "street_interview" | "pov_discovery" | "before_after" | "found_footage" | "visual_story" | "vlog",
  "cameraMode": "third_person" | "first_person_pov" | "phone_vlog" | "fixed_interview" | "macro_detail" | "surveillance",
  "narrativeDevice": "voiceover" | "direct_address" | "testimonial" | "silent_visual" | "dialogue",
  "subjectType": "person" | "place" | "object" | "process" | "concept" | "product",
  "energy": "calm" | "tense" | "fast" | "absurd" | "premium" | "eerie",
  "safetyNotes": [],
  "productionHints": {
    "likelyNeedsConsistentCharacter": false,
    "likelyNeedsContinuityBible": true,
    "recommendedAudioMode": "narration" | "none",
    "recommendedTemplate": "cinema" | "educatif" | "anime",
    "recommendedDuration": 15 | 30 | 45 | 60
  }
}`;

	const userPrompt = `Interface language: ${params.language}
User brief:
${params.prompt}`;

	try {
		const response = await generateJsonText({
			systemPrompt,
			userPrompt,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "initial",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			anthropicApiKey: params.anthropicApiKey,
			temperature: 0.1,
			lowQuality: true,
			onLog: async (entry) =>
				params.onTextGenerationLog?.({
					...entry,
					metadata: {
						...entry.metadata,
						phase: "brief_analysis",
					},
				}),
		});
		return normalizeBriefAnalysis(tryParseJson<RawBriefAnalysis>(response));
	} catch {
		return buildFallbackBriefAnalysis(params.prompt);
	}
}

function normalizeBriefAnalysis(raw: RawBriefAnalysis | null): ProjectBriefAnalysis {
	if (!raw) return buildFallbackBriefAnalysis("");

	const visualStyle = normalizeVideoVisualStyle(raw.visualStyle);
	const fallback = buildFallbackBriefAnalysis("", visualStyle);
	const category = getVisualStyleCategory(visualStyle) ?? "knowledge";
	const hints = raw.productionHints ?? {};

	return {
		category,
		visualStyle,
		confidence:
			typeof raw.confidence === "number"
				? Math.min(Math.max(raw.confidence, 0), 1)
				: fallback.confidence,
		intent: pick(raw.intent, [
			"explain",
			"transform",
			"interview",
			"story",
			"showcase",
			"meme",
			"atmosphere",
		], fallback.intent),
		format: pick(raw.format, [
			"narrated_short",
			"street_interview",
			"pov_discovery",
			"before_after",
			"found_footage",
			"visual_story",
			"vlog",
		], fallback.format),
		cameraMode: pick(raw.cameraMode, [
			"third_person",
			"first_person_pov",
			"phone_vlog",
			"fixed_interview",
			"macro_detail",
			"surveillance",
		], fallback.cameraMode),
		narrativeDevice: pick(raw.narrativeDevice, [
			"voiceover",
			"direct_address",
			"testimonial",
			"silent_visual",
			"dialogue",
		], fallback.narrativeDevice),
		subjectType: pick(raw.subjectType, [
			"person",
			"place",
			"object",
			"process",
			"concept",
			"product",
		], fallback.subjectType),
		energy: pick(raw.energy, [
			"calm",
			"tense",
			"fast",
			"absurd",
			"premium",
			"eerie",
		], fallback.energy),
		safetyNotes: Array.isArray(raw.safetyNotes)
			? raw.safetyNotes
					.map((item) => (typeof item === "string" ? item.trim() : ""))
					.filter(Boolean)
					.slice(0, 8)
			: [],
		productionHints: {
			likelyNeedsConsistentCharacter:
				hints.likelyNeedsConsistentCharacter === true,
			likelyNeedsContinuityBible:
				hints.likelyNeedsContinuityBible !== false,
			recommendedAudioMode: pick(
				hints.recommendedAudioMode,
				["narration", "none"],
				fallback.productionHints.recommendedAudioMode,
			) as VideoAudioMode,
			recommendedTemplate: pick(
				hints.recommendedTemplate,
				["cinema", "educatif", "anime"],
				fallback.productionHints.recommendedTemplate,
			) as VideoTemplate,
			recommendedDuration: pickDuration(
				hints.recommendedDuration,
				fallback.productionHints.recommendedDuration,
			),
		},
	};
}

function buildFallbackBriefAnalysis(
	prompt: string,
	forcedVisualStyle?: VideoVisualStyle,
): ProjectBriefAnalysis {
	const normalizedPrompt = prompt.toLowerCase();
	const visualStyle =
		forcedVisualStyle ??
		(normalizedPrompt.includes("interview") ||
		normalizedPrompt.includes("micro-trottoir")
			? "street_interview"
			: normalizedPrompt.includes("pov")
				? "pov"
				: normalizedPrompt.includes("avant") ||
						normalizedPrompt.includes("après") ||
						normalizedPrompt.includes("before") ||
						normalizedPrompt.includes("after")
					? "before_after"
					: normalizedPrompt.includes("vlog")
						? "documentary"
						: "none");
	const category = getVisualStyleCategory(visualStyle) ?? "knowledge";
	const isInterview = visualStyle === "street_interview";
	const isPov = visualStyle === "pov";
	const isVlog = normalizedPrompt.includes("vlog");

	return {
		category,
		visualStyle,
		confidence: forcedVisualStyle ? 0.6 : 0.45,
		intent: isInterview ? "interview" : category === "transformation" ? "transform" : "explain",
		format: isInterview
			? "street_interview"
			: isVlog
				? "vlog"
				: isPov
					? "pov_discovery"
					: "narrated_short",
		cameraMode: isInterview
			? "fixed_interview"
			: isVlog
				? "phone_vlog"
				: isPov
					? "first_person_pov"
					: "third_person",
		narrativeDevice: isInterview ? "testimonial" : isVlog ? "direct_address" : "voiceover",
		subjectType: "concept",
		energy: category === "atmospheric" ? "eerie" : "calm",
		safetyNotes: [],
		productionHints: {
			likelyNeedsConsistentCharacter: isInterview || isVlog,
			likelyNeedsContinuityBible: true,
			recommendedAudioMode: isInterview ? "none" : "narration",
			recommendedTemplate: "cinema",
			recommendedDuration: 30,
		},
	};
}

function pick<T extends string>(
	value: unknown,
	allowed: readonly T[],
	fallback: T,
): T {
	return typeof value === "string" && allowed.includes(value as T)
		? (value as T)
		: fallback;
}

function pickDuration(value: unknown, fallback: TargetDurationOption) {
	return value === 15 || value === 30 || value === 45 || value === 60
		? value
		: fallback;
}
