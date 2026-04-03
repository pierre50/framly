import type { StepId } from "../steps.js";
import type { ProjectAnalysis } from "./analysis.js";
import type { ComparisonContext } from "./analysis.js";
import type { Message } from "./messages.js";

export type ProjectJob = {
	id: string;
	jobId: string;
	progress: number;
	status: string;
	type?: string;
	result: ProjectJobResult;
	messages: Message[];
	analysisId?: string;
};

export type ProjectJobResult = {
	analysis?: ProjectAnalysis;
	autoComparison?: ComparisonContext;
	userError?: string;
	updatedName?: string;
	nextStepId?: StepId;
};
