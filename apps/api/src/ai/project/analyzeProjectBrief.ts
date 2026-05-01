import {
	getVisualStyleCategory,
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectLanguage,
	type TargetDurationOption,
	type VideoAudioMode,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import { isFakeMode } from "./decompose/dev/fakeData";
import { tryParseJson } from "./decompose/utils/json";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "./textGeneration";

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
	isVideoBrief?: unknown;
	rejectionReason?: unknown;
	visualStyle?: string;
	confidence?: number;
	intent?: string;
	format?: string;
	cameraMode?: string;
	narrativeDevice?: string;
	subjectType?: string;
	energy?: string;
	safetyNotes?: unknown;
	productionContract?: {
		bibleRules?: unknown;
		storyboardRules?: unknown;
		narrationRules?: unknown;
		imagePromptRules?: unknown;
		videoPromptRules?: unknown;
		negativeRules?: unknown;
	};
	productionProfile?: {
		formatGrammar?: unknown;
		cameraGrammar?: unknown;
		sceneCadence?: {
			targetSceneCount?: unknown;
			targetSceneCountsByDuration?: unknown;
			preferredDurations?: unknown;
		};
		narrationGrammar?: unknown;
		imageGrammar?: unknown;
		videoGrammar?: unknown;
		forbiddenRules?: unknown;
		aestheticStyle?: unknown;
	};
	productionHints?: {
		likelyNeedsConsistentCharacter?: unknown;
		likelyNeedsContinuityBible?: unknown;
		recommendedAudioMode?: unknown;
		recommendedTemplate?: unknown;
		recommendedTone?: unknown;
		recommendedDuration?: unknown;
		proofMode?: unknown;
	};
}

export interface ProjectBriefAnalysisResult {
	analysis: ProjectBriefAnalysis;
	isVideoBrief: boolean;
	rejectionReason: string | null;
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
}): Promise<ProjectBriefAnalysisResult> {
	const localInvalidReason = getLocallyInvalidBriefReason(params.prompt);
	if (localInvalidReason) {
		return {
			analysis: buildFallbackBriefAnalysis(params.prompt),
			isVideoBrief: false,
			rejectionReason: localInvalidReason,
		};
	}

	if (isFakeMode(params.fakeData)) {
		return {
			analysis: buildFallbackBriefAnalysis(params.prompt),
			isVideoBrief: true,
			rejectionReason: null,
		};
	}

	const systemPrompt = `You classify short-form AI video briefs for Framly.
Return ONLY valid JSON.

Choose exactly one visualStyle from:
${VISUAL_STYLES.join(", ")}

Rules:
- First decide whether the user brief can become a concrete short video scenario.
- Set isVideoBrief to false only when the brief is too vague, meta-only, a greeting/test, unrelated text, or lacks any filmable subject/action/process/story after a reasonable interpretation.
- Accept compact ideas if they contain a visible subject with an action, transformation, process, place, product showcase, interview premise, atmosphere, or story seed.
- Do not reject just because the idea is broad, surreal, funny, simple, or needs creative expansion.
- If isVideoBrief is false, write a short rejectionReason explaining what is missing.
- visualStyle is the internal routing style — it encodes EITHER the format grammar OR the rendering aesthetic, whichever is more important for routing decisions.
- productionProfile.aestheticStyle is the visual rendering aesthetic. Set it when visualStyle encodes a format grammar (street_interview, pov, vlog) AND the user also specifies a rendering aesthetic (dreamcore, liminal, archive_vhs, disposable_film, etc.). Example: "micro-trottoir in a dreamcore aesthetic" → visualStyle=street_interview, aestheticStyle=dreamcore. When visualStyle is already the rendering aesthetic (historical, dreamcore, editorial…), leave aestheticStyle null.
- If the user asks for a street interview, micro-trottoir, stranger answering a question, or interviewee speaking to an off-camera interviewer, pick street_interview.
- If the user says POV or first-person, prefer visualStyle pov unless another aesthetic is more important; still set cameraMode first_person_pov.
- If the user asks for vlog, talking-to-camera, day in my life, follow me, handheld creator footage where the person speaks directly to the lens, set format vlog and cameraMode phone_vlog. For now pick the closest visualStyle, usually documentary, disposable_film, pov, or none.
- For vlog / phone_vlog, set productionHints.recommendedAudioMode to "none": the creator should speak inside the generated clips, not use separate voice-over narration.
- If the user describes footage filmed with a phone pointed at the world — capturing an event, a scene, a moment, street footage, spontaneous footage, citizen-journalist style, "filmed with my phone", "shaky phone camera", "raw phone footage", "je filme avec mon téléphone" — set cameraMode raw_handheld. The key distinction from phone_vlog: raw_handheld has NO creator talking to the lens, NO selfie framing; the phone is pointed at the scene, not at the holder's face. Pick the closest visualStyle (documentary, disposable_film, street_interview, none, etc.) and set recommendedAudioMode "none" so any dialogue comes from inside the clips.
- productionContract is the compatibility creative contract for every later LLM call. Put format-specific rules there instead of relying on hidden backend style grammars. Rules must be concrete, short, and derived from the user brief + detected format/camera/style.
- productionProfile is the structured production grammar. Use it to encode the actual format/camera/narration/image/video rules later LLM calls should obey.
- Use productionContract and productionProfile to encode decisions such as "phone is the camera viewpoint", "POV only shows hands", "historical bystanders should not speak modern French/English", "image prompt should feel like raw vertical phone footage", or "video prompt must quote creator speech in the project language".
- Build productionProfile from the detected properties, not from generic style stereotypes:
  - format decides the content grammar (vlog = live creator clip, street_interview = testimony, narrated_short = voiceover explainer, found_footage = recorded evidence, visual_story = action beats).
  - cameraMode decides cameraGrammar (phone_vlog = creator talks to lens; raw_handheld = phone films the world, no creator face; first_person_pov = viewer's eyes with visible hands; fixed_interview = static chest-up; macro_detail = extreme close-up; surveillance = overhead fixed; third_person = standard).
  - visualStyle adds only concrete visual/rendering constraints that are useful for this brief.
  - intent decides scene purpose (explain, transform, interview, story, showcase, meme, atmosphere).
  - energy decides pacing and movement. Match energy to the detected visualStyle — do NOT default to "premium":
    - what_if, mashup → "fast" (rapid evidence stacking, no contemplative pauses)
    - GLOBAL storyboardRules constraint: NEVER suggest "start with context/background/history", "open with an establishing shot of [place]", "begin by introducing [subject] before the main event", or any rule that puts slow scene-setting before the hook. Scene 1 must always be the single most scroll-stopping moment — the hook comes first regardless of topic.
    - WHAT-IF specific: do NOT add rules like "start with the intact [place/object]" or "open on the alternate world at rest" — the hook must be the impossible artifact in close-up.
    - HISTORICAL/SCIENCE/DOCUMENTARY specific: do NOT add rules like "open with historical context" or "introduce the subject before the main fact" — start with the counterintuitive fact or the uncomfortable finding.
    - FORBIDDEN negativeRules for knowledge/speculative styles (what_if, historical, science, documentary, mashup): do NOT add "no text overlays" or "no captions on screen" — text overlays are standard TikTok production elements for these formats.
    - ATMOSPHERIC/NOSTALGIC styles (disposable_film, dreamcore, liminal): do NOT add "escalate wrongness" or "build horror" rules — these styles are about texture, memory, or uncanny warmth, not dread.
    - absurd → "absurd"
    - historical, science, documentary → "tense" or "fast" (never "premium" — premium implies slow cinematic contemplation)
    - pov, body, mental → "tense"
    - dreamcore, liminal, weirdcore, analog_horror, archive_vhs, ps2, disposable_film → "eerie"
    - editorial → "premium" (the only format where premium is correct)
    - street_interview, restoration, makeover, before_after, construction → "calm" or "fast"
- productionProfile must be specific enough that later LLMs can generate final user-visible imagePrompt/videoPrompt without hidden backend injection.
- sceneCadence should decide pacing for later planning. Prefer targetSceneCountsByDuration when the ideal scene count changes with total runtime. Examples: phone-vlog can use {"15":3,"30":5,"45":6,"60":7}; street interview can use {"15":2,"30":3,"45":5,"60":6}; very fast meme/absurd formats can use more short beats; calm atmospheric formats can use fewer longer beats.
  WHAT-IF / SPECULATIVE CADENCE CONSTRAINT: what_if and mashup evidence scenes need at least 5s each to establish the impossible artifact. Use {"15":4,"30":6,"45":8,"60":9} — never 7+ scenes for 30s. With only [3,5,7,10] as valid durations, 7 scenes at 30s forces the planner to assign 3s to evidence beats, which is too short to render alternate-world content. 6 scenes × 5s = 30s exactly.
- Fill forbiddenRules with provider-facing negatives whenever the format implies them: visible phone-as-prop mistakes, impossible camera, modern dialogue in old eras, captions/text overlays, cinematic moves, reenactment, full-body POV, etc.
- Prefer property-aware rules over style labels. BAD: "make it documentary". GOOD: "observational handheld hold, one real process detail becomes visible, no staged cinematic push-in".
- productionHints.proofMode encodes how the video proves its point. Pick the most fitting value:
  - "contrast": before/after, makeover, restoration — the proof is a side-by-side or sequential state change.
  - "process": construction, science with steps, how-it's-made — the proof is a visible mechanism unfolding.
  - "accumulation": historical, documentary, science — the proof is stacking named facts/evidence one by one.
  - "testimony": street_interview, documentary with witnesses — the proof is human voices speaking from experience.
  - "atmosphere": dreamcore, liminal, disposable_film — no argumentative proof; the experience IS the content.
  - null: when no single mode dominates (meme, absurd, mashup, showcase).
- Do not invent unsafe content. Put any safety concern in safetyNotes.
- category is derived server-side from visualStyle, so do not return category.

JSON shape:
{
  "isVideoBrief": true,
  "rejectionReason": null,
  "visualStyle": "science",
  "intent": "explain" | "transform" | "interview" | "story" | "showcase" | "meme" | "atmosphere",
  "format": "narrated_short" | "street_interview" | "pov_discovery" | "before_after" | "found_footage" | "visual_story" | "vlog",
  "cameraMode": "third_person" | "first_person_pov" | "phone_vlog" | "raw_handheld" | "fixed_interview" | "macro_detail" | "surveillance",
  "narrativeDevice": "voiceover" | "direct_address" | "testimonial" | "silent_visual" | "dialogue",
  "subjectType": "person" | "place" | "object" | "process" | "concept" | "product",
  "energy": "calm" | "tense" | "fast" | "absurd" | "premium" | "eerie",
  "productionContract": {
    "bibleRules": ["0-6 rules for casting and continuity bible generation"],
    "storyboardRules": ["0-8 rules for storyboard structure, scene count/pacing, and interactions"],
    "narrationRules": ["0-8 rules for narration or spoken dialogue"],
    "imagePromptRules": ["0-8 rules for image prompt LLM"],
    "videoPromptRules": ["0-8 rules for video prompt LLM"],
    "negativeRules": ["0-8 things later LLMs must avoid"]
  },
  "productionProfile": {
    "formatGrammar": "one short sentence naming the filming/content grammar for this specific brief",
    "cameraGrammar": ["0-8 concrete camera/framing rules"],
    "sceneCadence": {
      "targetSceneCount": null,
      "targetSceneCountsByDuration": { "15": 3, "30": 5, "45": 6, "60": 7 },
      "preferredDurations": [3, 5, 7, 10]
    },
    "narrationGrammar": ["0-8 concrete narration/spoken-dialogue rules"],
    "imageGrammar": ["0-8 concrete image-prompt rules"],
    "videoGrammar": ["0-8 concrete video-prompt rules"],
    "forbiddenRules": ["0-8 concrete forbidden moves, props, wording, or generated artifacts"],
    "aestheticStyle": null
  },
  "productionHints": {
    "likelyNeedsConsistentCharacter": false,
    "likelyNeedsContinuityBible": true,
    "proofMode": null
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
		return normalizeBriefAnalysisResult(
			tryParseJson<RawBriefAnalysis>(response),
			params.prompt,
		);
	} catch {
		return {
			analysis: buildFallbackBriefAnalysis(params.prompt),
			isVideoBrief: true,
			rejectionReason: null,
		};
	}
}

function normalizeBriefAnalysisResult(
	raw: RawBriefAnalysis | null,
	prompt: string,
): ProjectBriefAnalysisResult {
	const fallbackInvalidReason = getLocallyInvalidBriefReason(prompt);
	const analysis = normalizeBriefAnalysis(raw);
	const isVideoBrief =
		fallbackInvalidReason === null && raw?.isVideoBrief !== false;
	const rejectionReason =
		fallbackInvalidReason ??
		(typeof raw?.rejectionReason === "string"
			? raw.rejectionReason.trim() || null
			: null);

	return {
		analysis,
		isVideoBrief,
		rejectionReason: isVideoBrief ? null : rejectionReason,
	};
}

function normalizeBriefAnalysis(
	raw: RawBriefAnalysis | null,
): ProjectBriefAnalysis {
	if (!raw) return buildFallbackBriefAnalysis("");

	const visualStyle = normalizeVideoVisualStyle(
		raw.visualStyle as VideoVisualStyle | null | undefined,
	);
	const fallback = buildFallbackBriefAnalysis("", visualStyle);
	const category = getVisualStyleCategory(visualStyle) ?? "knowledge";
	const hints = raw.productionHints ?? {};
	const contract = raw.productionContract ?? {};
	const fallbackContract = buildFallbackProductionContract({
		isInterview:
			visualStyle === "street_interview" ||
			raw.format === "street_interview" ||
			raw.cameraMode === "fixed_interview",
		isPov: visualStyle === "pov" || raw.cameraMode === "first_person_pov",
		isVlog: raw.format === "vlog" || raw.cameraMode === "phone_vlog",
		isRawHandheld: raw.cameraMode === "raw_handheld",
	});
	const fallbackSceneCadence = buildFallbackSceneCadence({
		isInterview:
			visualStyle === "street_interview" ||
			raw.format === "street_interview" ||
			raw.cameraMode === "fixed_interview",
		isPov: visualStyle === "pov" || raw.cameraMode === "first_person_pov",
		isVlog: raw.format === "vlog" || raw.cameraMode === "phone_vlog",
		isRawHandheld: raw.cameraMode === "raw_handheld",
	});
	const productionContract = {
		bibleRules: normalizeRuleList(
			contract.bibleRules,
			fallbackContract.bibleRules,
		),
		storyboardRules: normalizeRuleList(
			contract.storyboardRules,
			fallbackContract.storyboardRules,
		),
		narrationRules: normalizeRuleList(
			contract.narrationRules,
			fallbackContract.narrationRules,
		),
		imagePromptRules: normalizeRuleList(
			contract.imagePromptRules,
			fallbackContract.imagePromptRules,
		),
		videoPromptRules: normalizeRuleList(
			contract.videoPromptRules,
			fallbackContract.videoPromptRules,
		),
		negativeRules: normalizeRuleList(
			contract.negativeRules,
			fallbackContract.negativeRules,
		),
	};
	const productionProfile = normalizeProductionProfile(
		raw.productionProfile,
		productionContract,
		fallbackSceneCadence,
	);

	return {
		category,
		visualStyle,
		confidence:
			typeof raw.confidence === "number"
				? Math.min(Math.max(raw.confidence, 0), 1)
				: fallback.confidence,
		intent: pick(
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
			fallback.intent,
		),
		format: pick(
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
			fallback.format,
		),
		cameraMode: pick(
			raw.cameraMode,
			[
				"third_person",
				"first_person_pov",
				"phone_vlog",
				"raw_handheld",
				"fixed_interview",
				"macro_detail",
				"surveillance",
			],
			fallback.cameraMode,
		),
		narrativeDevice: pick(
			raw.narrativeDevice,
			[
				"voiceover",
				"direct_address",
				"testimonial",
				"silent_visual",
				"dialogue",
			],
			fallback.narrativeDevice,
		),
		subjectType: pick(
			raw.subjectType,
			["person", "place", "object", "process", "concept", "product"],
			fallback.subjectType,
		),
		energy: clampEnergyForStyle(
			pick(raw.energy, ["calm", "tense", "fast", "absurd", "premium", "eerie"], fallback.energy) as Energy,
			visualStyle,
		),
		safetyNotes: Array.isArray(raw.safetyNotes)
			? raw.safetyNotes
					.map((item) => (typeof item === "string" ? item.trim() : ""))
					.filter(Boolean)
					.slice(0, 8)
			: [],
		productionContract,
		productionProfile,
		productionHints: {
			likelyNeedsConsistentCharacter:
				hints.likelyNeedsConsistentCharacter === true,
			likelyNeedsContinuityBible: hints.likelyNeedsContinuityBible !== false,
			recommendedAudioMode: pick(
				raw.format === "vlog" || raw.cameraMode === "phone_vlog" || raw.cameraMode === "raw_handheld"
					? "none"
					: hints.recommendedAudioMode,
				["narration", "none"],
				fallback.productionHints.recommendedAudioMode,
			) as VideoAudioMode,
			recommendedTemplate: pick(
				hints.recommendedTemplate,
				["cinema", "educatif", "anime"],
				fallback.productionHints.recommendedTemplate,
			) as VideoTemplate,
			recommendedTone: pick(
				hints.recommendedTone,
				["humor", "serious", "dramatic"],
				fallback.productionHints.recommendedTone,
			) as VideoTone,
			recommendedDuration: pickDuration(
				hints.recommendedDuration,
				fallback.productionHints.recommendedDuration,
			),
			proofMode: ((): ProjectBriefAnalysis["productionHints"]["proofMode"] => {
				const allowed = ["contrast", "process", "accumulation", "testimony", "atmosphere"] as const;
				return typeof hints.proofMode === "string" && allowed.includes(hints.proofMode as typeof allowed[number])
					? (hints.proofMode as typeof allowed[number])
					: null;
			})(),
		},
	};
}

function getLocallyInvalidBriefReason(prompt: string): string | null {
	const normalizedPrompt = prompt
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!normalizedPrompt) return "empty_prompt";

	const genericPrompts = new Set([
		"test",
		"hello",
		"hi",
		"salut",
		"bonjour",
		"coucou",
		"prompt",
		"video",
		"fais une video",
		"faire une video",
		"cree une video",
		"creer une video",
		"make a video",
		"create a video",
		"viral video",
		"video virale",
	]);
	if (genericPrompts.has(normalizedPrompt)) return "generic_prompt";

	return null;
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
	const productionContract = buildFallbackProductionContract({
		isInterview,
		isPov,
		isVlog,
	});
	const productionProfile = normalizeProductionProfile(
		null,
		productionContract,
		buildFallbackSceneCadence({ isInterview, isPov, isVlog }),
	);

	return {
		category,
		visualStyle,
		confidence: forcedVisualStyle ? 0.6 : 0.45,
		intent: isInterview
			? "interview"
			: category === "transformation"
				? "transform"
				: "explain",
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
		narrativeDevice: isInterview
			? "testimonial"
			: isVlog
				? "direct_address"
				: "voiceover",
		subjectType: "concept",
		energy: category === "atmospheric" ? "eerie" : "calm",
		safetyNotes: [],
		productionContract,
		productionProfile,
		productionHints: {
			likelyNeedsConsistentCharacter: isInterview || isVlog,
			likelyNeedsContinuityBible: true,
			recommendedAudioMode: isInterview || isVlog ? "none" : "narration",
			recommendedTemplate: "cinema",
			recommendedTone: isPov || category === "atmospheric" ? "dramatic" : "serious",
			recommendedDuration: 30,
			proofMode: null,
		},
	};
}

function normalizeRuleList(value: unknown, fallback: string[]): string[] {
	const source = Array.isArray(value) ? value : fallback;
	return source
		.map((item) => (typeof item === "string" ? item.trim() : ""))
		.filter(Boolean)
		.slice(0, 8);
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
	fallback: Partial<Record<TargetDurationOption, number>> = {},
): Partial<Record<TargetDurationOption, number>> {
	const raw = value && typeof value === "object" && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
	const result: Partial<Record<TargetDurationOption, number>> = {};
	for (const duration of [15, 30, 45, 60] as const) {
		const count = normalizeSceneCount(raw[String(duration)] ?? fallback[duration]);
		if (count) result[duration] = count;
	}
	return result;
}

function buildFallbackSceneCadence(params: {
	isInterview: boolean;
	isVlog: boolean;
	isPov: boolean;
	isRawHandheld?: boolean;
}): ProjectBriefAnalysis["productionProfile"]["sceneCadence"] {
	if (params.isInterview) {
		return {
			targetSceneCount: null,
			targetSceneCountsByDuration: { 15: 2, 30: 3, 45: 5, 60: 6 },
			preferredDurations: [10, 7, 5],
		};
	}
	if (params.isVlog) {
		return {
			targetSceneCount: null,
			targetSceneCountsByDuration: { 15: 3, 30: 5, 45: 6, 60: 7 },
			preferredDurations: [3, 5],
		};
	}
	if (params.isPov) {
		return {
			targetSceneCount: null,
			targetSceneCountsByDuration: { 15: 3, 30: 6, 45: 8, 60: 9 },
			preferredDurations: [3, 5, 7],
		};
	}
	if (params.isRawHandheld) {
		return {
			targetSceneCount: null,
			targetSceneCountsByDuration: { 15: 3, 30: 5, 45: 7, 60: 8 },
			preferredDurations: [3, 5, 7],
		};
	}
	return {
		targetSceneCount: null,
		targetSceneCountsByDuration: {},
		preferredDurations: [],
	};
}

function normalizeProductionProfile(
	value: RawBriefAnalysis["productionProfile"] | null | undefined,
	contract: ProjectBriefAnalysis["productionContract"],
	fallbackSceneCadence: ProjectBriefAnalysis["productionProfile"]["sceneCadence"],
): ProjectBriefAnalysis["productionProfile"] {
	const raw = value && typeof value === "object" ? value : {};
	const cadence =
		raw.sceneCadence &&
		typeof raw.sceneCadence === "object" &&
		!Array.isArray(raw.sceneCadence)
			? raw.sceneCadence
			: {};
	const targetSceneCount =
		normalizeSceneCount(cadence.targetSceneCount) ??
		fallbackSceneCadence.targetSceneCount;
	const targetSceneCountsByDuration = normalizeSceneCountsByDuration(
		cadence.targetSceneCountsByDuration,
		fallbackSceneCadence.targetSceneCountsByDuration,
	);
	const preferredDurations = Array.isArray(cadence.preferredDurations)
		? cadence.preferredDurations.filter(
				(duration): duration is 3 | 5 | 7 | 10 =>
					duration === 3 || duration === 5 || duration === 7 || duration === 10,
			)
		: fallbackSceneCadence.preferredDurations;

	const rawAestheticStyle =
		typeof raw.aestheticStyle === "string"
			? normalizeVideoVisualStyle(raw.aestheticStyle as VideoVisualStyle)
			: null;
	const aestheticStyle =
		rawAestheticStyle && rawAestheticStyle !== "none" ? rawAestheticStyle : null;

	return {
		formatGrammar:
			typeof raw.formatGrammar === "string" && raw.formatGrammar.trim()
				? raw.formatGrammar.trim().slice(0, 240)
				: "",
		cameraGrammar: normalizeRuleList(
			raw.cameraGrammar,
			[
				...contract.imagePromptRules,
				...contract.videoPromptRules,
			].filter((rule) => /camera|lens|frame|shot|handheld|pov|phone/i.test(rule)),
		),
		sceneCadence: {
			targetSceneCount,
			targetSceneCountsByDuration,
			preferredDurations,
		},
		narrationGrammar: normalizeRuleList(
			raw.narrationGrammar,
			contract.narrationRules,
		),
		imageGrammar: normalizeRuleList(
			raw.imageGrammar,
			contract.imagePromptRules,
		),
		videoGrammar: normalizeRuleList(
			raw.videoGrammar,
			contract.videoPromptRules,
		),
		forbiddenRules: normalizeRuleList(
			raw.forbiddenRules,
			contract.negativeRules,
		),
		aestheticStyle,
	};
}

function buildFallbackProductionContract(params: {
	isInterview: boolean;
	isPov: boolean;
	isVlog: boolean;
	isRawHandheld?: boolean;
}): ProjectBriefAnalysis["productionContract"] {
	if (params.isInterview) {
		return {
			bibleRules: [
				"Keep one recurring interviewee identity unless the brief clearly asks for multiple speakers.",
			],
			storyboardRules: [
				"Structure scenes as spoken testimony beats rather than reenactment.",
				"Prefer fewer, longer beats so the speaker has room to talk.",
			],
			narrationRules: [
				"Write first-person spoken testimony in the project language.",
			],
			imagePromptRules: [
				"Use raw vertical daytime street-interview framing with interviewer-held microphone.",
			],
			videoPromptRules: [
				"Keep the shot mostly static with natural mouth movement and no reenactment cutaways.",
			],
			negativeRules: [
				"No cinematic reenactment, generated captions, app UI, or dramatic camera moves.",
			],
		};
	}

	if (params.isVlog) {
		return {
			bibleRules: [
				"Treat the phone as the camera viewpoint, not a visible carried prop.",
				"Keep the recurring creator identity focused on visible face, outfit, posture, and expression.",
			],
			storyboardRules: [
				"Every scene should contain a live interaction, obstacle, reaction, or decision, not only scenery.",
				"Prefer fewer spoken beats of about 5-7 seconds over many tiny cuts.",
			],
			narrationRules: [
				"Narration is the creator's exact spoken line to the phone lens in the project language.",
				"Use first-person live reaction or direct address; avoid third-person captions.",
			],
			imagePromptRules: [
				'Start every image prompt with "Vertical 9:16 vlog POV,".',
				"First frame should feel like real vertical phone-vlog footage.",
				"Do not show a smartphone in the creator's hand unless it is a mirror/third-person shot or another character interacts with it.",
				"Avoid detached outside-observer camera angles such as low-angle feet shots, overhead shots, or wide establishing shots unless the brief explicitly asks for them.",
			],
			videoPromptRules: [
				"Use handheld phone-vlog motion and quote the creator's exact spoken line when present.",
				"Other people respond only in language, sounds, or gestures plausible for their world and era.",
			],
			negativeRules: [
				"No dolly, orbit, drone, glossy cinematic tableau, generated captions, social UI, visible phone-as-prop repetition, or detached cinematic low-angle/overhead vlog framing.",
			],
		};
	}

	if (params.isPov) {
		return {
			bibleRules: [
				"Represent POV characters through hands, gear, and viewpoint only when the camera is first-person.",
			],
			storyboardRules: [
				"Keep each beat directly experienced from the viewer's position.",
			],
			narrationRules: [
				"Keep narration immediate and sensory; avoid external camera descriptions.",
			],
			imagePromptRules: [
				"Show what the viewer sees, with hands or tools only when they are actually in front of the lens.",
			],
			videoPromptRules: [
				"Animate first-person movement from the image state; do not describe the POV character as a full body.",
			],
			negativeRules: [
				"No visible camera, helmet, mask, full-body POV character, or impossible external angle.",
			],
		};
	}

	if (params.isRawHandheld) {
		return {
			bibleRules: [
				"The phone is the camera pointed at the world — never a visible prop in someone's hand.",
			],
			storyboardRules: [
				"Each scene is a moment captured as it happens, not staged or directed.",
				"Prefer shorter beats that feel spontaneous; avoid slow establishing shots.",
			],
			narrationRules: [
				"Any speech comes from people in the scene, not from a narrator outside the footage.",
			],
			imagePromptRules: [
				"Frame as raw handheld phone footage: slight organic imperfection, caught-in-the-moment feel, no cinematic polish.",
				"Do not show the phone as a prop or the person holding it.",
			],
			videoPromptRules: [
				"Use subtle micro-tremor and natural drift throughout — the camera is a real person's hand, not a gimbal.",
				"Camera movement follows the subject organically; no smooth dolly, orbit, or cinematic camera move.",
			],
			negativeRules: [
				"No gimbal glide, dolly push, drone angle, cinematic rack focus, or visible phone-as-prop.",
				"No creator face, no selfie framing, no talking-to-camera.",
			],
		};
	}

	return {
		bibleRules: [],
		storyboardRules: [],
		narrationRules: [],
		imagePromptRules: [],
		videoPromptRules: [],
		negativeRules: [],
	};
}

type Energy = "calm" | "tense" | "fast" | "absurd" | "premium" | "eerie";

function clampEnergyForStyle(energy: Energy, visualStyle: VideoVisualStyle): Energy {
	switch (visualStyle) {
		case "what_if":
		case "mashup":
			return "fast";
		case "absurd":
			return "absurd";
		case "historical":
		case "science":
		case "documentary":
		case "pov":
			return energy === "premium" ? "tense" : energy;
		case "body":
		case "mental":
			return energy === "premium" || energy === "calm" ? "tense" : energy;
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
			return energy === "premium" ? "eerie" : energy;
		default:
			return energy;
	}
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
