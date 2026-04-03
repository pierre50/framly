import type { StepConfigOption, StepId } from "../steps.js";
import type { ProjectFile } from "./core.js";

export type MessageRole = "user" | "bot" | "assistant";

export interface FileData {
	id: string;
	name: string;
	url: string;
	type: string;
	size?: number;
}

export interface Message {
	id: string;
	role: MessageRole;
	content?: string;
	description?: string;
	type?: "text" | "file" | "options" | "system";
	options?: StepConfigOption[];
	createdAt?: string;
	stepId: StepId;
	value?: string;
	uploading?: boolean;
	fileData?: FileData;
	fromOptions?: boolean;
	groupId: string;
	removeAfterUse?: boolean;
	metadata?: { analysisId?: string; type?: string } | null;
	isStreaming?: boolean;
}

export interface SyncChatStateParams {
	stepId: StepId;
	activeGroupId: string;
}

export type AskStepFn = (
	stepId: StepId,
	currentMessages: Message[],
	context: { groupId: string },
) => Message[];

export type HandleNextFn = (
	nextStep?: StepId,
	params?: { messages?: Message[] },
) => void;

export type SyncChatStateFn = (params: SyncChatStateParams) => void;

export type AddMessageFn = (
	role: MessageRole,
	payload: Partial<Message>,
	type?: Message["type"],
) => Message[];

export type PreventStartAnalyzeFn = (
	project: Partial<import("./core.js").Project>,
	files: ProjectFile[],
) => void;
