import type { ComparisonAnalysis } from "../analysis/comparison/index.js";
import type { QuoteAnalysis } from "../analysis/quote/index.js";
import type { SimulationAnalysis } from "../analysis/simulation/index.js";
import type { StepId } from "../steps.js";

export type ProjectAnalysisType =
	| "simulation"
	| "quote_analysis"
	| "comparison";

export type ProjectAnalysisStatus = "pending" | "processing" | "done" | "error";

export type AnalysisData =
	| QuoteAnalysis.Data
	| SimulationAnalysis.Data
	| ComparisonAnalysis.Data
	| { userError: string };

export interface ProjectAnalysis<T = AnalysisData> {
	id: string;
	type: ProjectAnalysisType;
	data: T;
	metadata?:
		| QuoteAnalysis.Result["metadata"]
		| SimulationAnalysis.Metadata
		| Record<string, unknown>;
	groupId: string;
	createdAt: string;
	feedbackRating: 0 | 1;
	fileId?: string;
	status: ProjectAnalysisStatus;
}

export type AnalyseProjectBody = {
	type: ProjectAnalysisType;
	autoComparison: boolean;
	chatContext?: {
		activeGroupId: string;
		currentStep: StepId;
	};
};

export interface AIHistoryItem {
	step: string;
	question: string;
	answer: string;
}

export interface ComparisonContext {
	quotes: ProjectAnalysis<QuoteAnalysis.Data>[];
}
