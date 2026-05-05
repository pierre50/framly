import { type ProjectBriefAnalysis, type ProjectLanguage } from "@framly/shared";
import { isFakeMode } from "./decompose/dev/fakeData";
import { tryParseJson } from "./decompose/utils/json";
import { generateJsonText, type TextGenerationLogEntry, type TextGenerationProvider } from "./textGeneration";
import { buildBriefAnalysisSystemPrompt } from "./brief/prompt";
import { buildFallbackBriefAnalysis, getLocallyInvalidBriefReason } from "./brief/fallbacks";
import { normalizeBriefAnalysis, type RawBriefAnalysis } from "./brief/normalize";

export type { RawBriefAnalysis };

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
		return { analysis: buildFallbackBriefAnalysis(params.prompt), isVideoBrief: false, rejectionReason: localInvalidReason };
	}

	if (isFakeMode(params.fakeData)) {
		return { analysis: buildFallbackBriefAnalysis(params.prompt), isVideoBrief: true, rejectionReason: null };
	}

	try {
		const response = await generateJsonText({
			systemPrompt: buildBriefAnalysisSystemPrompt(),
			userPrompt: `Interface language: ${params.language}\nUser brief:\n${params.prompt}`,
			provider: params.provider,
			traceGroupId: params.traceGroupId,
			requestKind: "initial",
			openaiApiKey: params.openaiApiKey,
			falApiKey: params.falApiKey,
			anthropicApiKey: params.anthropicApiKey,
			temperature: 0.1,
			onLog: async (entry) =>
				params.onTextGenerationLog?.({ ...entry, metadata: { ...entry.metadata, phase: "brief_analysis" } }),
		});
		return normalizeBriefAnalysisResult(tryParseJson<RawBriefAnalysis>(response), params.prompt);
	} catch {
		return { analysis: buildFallbackBriefAnalysis(params.prompt), isVideoBrief: true, rejectionReason: null };
	}
}

export function normalizeBriefAnalysisResult(
	raw: RawBriefAnalysis | null,
	prompt: string,
): ProjectBriefAnalysisResult {
	const localInvalidReason = getLocallyInvalidBriefReason(prompt);
	const analysis = normalizeBriefAnalysis(raw, prompt);
	const isVideoBrief = localInvalidReason === null && raw?.isVideoBrief !== false;
	const rejectionReason =
		localInvalidReason ??
		(typeof raw?.rejectionReason === "string" ? raw.rejectionReason.trim() || null : null);

	return {
		analysis,
		isVideoBrief,
		rejectionReason: isVideoBrief ? null : rejectionReason,
	};
}
