export type StepScope = "profile" | "project";

export type StepId =
	| "START"
	| "INFO_COLLECT"
	| "QUOTE_COLLECT"
	| "LOCATION_CHECK"
	| "LOCATION_UPDATE"
	| "ANALYZE_CONFIRM"
	| "ANALYZE_DONE"
	| "ANALYZE_ERROR"
	| "AFTER_ANALYSIS_HUB";

export type FileType = "images" | "pdfs" | "all";

export type StepInputMode = "text-only" | "file-only" | "mixed" | "none";

export type OptionsMode = "single" | "multiple";

export type ActionStep =
	| "START_ANALYZE"
	| "ARCHIVE_AND_REDIRECT"
	| "SEARCH_PRO";

export type IconName =
	| "Home"
	| "Key"
	| "TrendingUp"
	| "Building2"
	| "Calculator"
	| "FileSearch"
	| "Layers"
	| "PenTool"
	| "Sparkles"
	| "PlusCircle"
	| "MapPin"
	| "Archive"
	| "ArrowRight"
	| "Car"
	| "TreePine"
	| "Laptop"
	| "Check";

export interface LoopConfig {
	counterValueKey?: string;
	loopId: string;
	exitStep?: StepId;
	restartStep?: StepId;
}

export type StepConfigOption = {
	label: string;
	value: string;
	nextStep?: StepId;
	description?: string;
	tag?: string;
	iconName?: IconName;
	actionStep?: ActionStep;
	colorScheme?: "blue" | "purple" | "emerald" | "orange" | "gray";
	condition?: string;
};

export interface ConditionalStep {
	sourceStep: StepId;
	value: string;
	nextStep: StepId;
}

export interface StepConfig {
	placeholder?: string;
	question?: string;
	description?: string;
	inputMode?: StepInputMode;
	uploadSuccessMessage?: string;
	allowedFileTypes?: FileType;
	actionLabel?: string;
	nextStep?: StepId;
	actionStep?: ActionStep;
	isOptional?: boolean;
	options?: StepConfigOption[];
	optionsMode?: OptionsMode;
	scope?: StepScope;
	loopConfig?: LoopConfig;
	removeAfterUse?: boolean;
}
