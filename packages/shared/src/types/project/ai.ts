import type { QuoteAnalysis } from "../analysis/quote/index.js";
import type { SimulationAnalysis } from "../analysis/simulation/index.js";
import type { ProjectAnalysis } from "./analysis.js";

export type ExtractedText = {
	type: "text";
	value: string;
};

export type ExtractedImage = {
	type: "image_url";
	value: string;
	mimeType: string;
};

export type ExtractedContent = ExtractedImage | ExtractedText;

export interface AIContext {
	postalCode?: string;
	history?: string;
	simulation?: ProjectAnalysis<SimulationAnalysis.Data> | null;
	files?: ExtractedContent[];
	quotes?: ProjectAnalysis<QuoteAnalysis.Data>[];
	projectId: string;
	activeGroupId: string | undefined;
}

export type AIImageContent = {
	type: "image_url";
	image_url: {
		url: string;
		detail?: "high" | "low" | "auto";
	};
};

export type AIContent =
	| string
	| Array<{ type: "text"; text: string } | AIImageContent>;

export type AIMessage =
	| { role: "system" | "assistant"; content: string }
	| { role: "user"; content: AIContent };
