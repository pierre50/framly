import type { StepId } from "../steps.js";
import type { ProjectJob } from "./jobs.js";
import type { Message } from "./messages.js";

export type ProjectCategory = "building" | "auto" | "garden" | "it";

export interface ProjectFile {
	id: string;
	name: string;
	url: string;
	type: string;
	size: number;
	status?: "pending" | "success" | "uploading" | "error";
	category?: string;
	groupId: string;
	createdAt: string;
	updatedAt?: string;
	file?: File;
}

export interface Project {
	id: string;
	name: string;
	files: ProjectFile[];
	isManualName: boolean;
	category: ProjectCategory;
	createdAt: string;
	updatedAt?: string;
	totalAmount?: number;
	currentStep: StepId;
	activeGroupId: string;
	status?: "pending" | "archived";
	activeJobs?: ProjectJob[];
	zipCode?: string;
	userId?: string;
	sessionId?: string;
}

export type ProjectListItem = Pick<
	Project,
	"id" | "status" | "createdAt" | "updatedAt" | "name" | "currentStep"
>;

export interface CreateProjectBody {
	zipCode?: string;
	currentStep?: StepId;
	activeGroupId?: string;
	messages?: Message[];
	files?: ProjectFile[];
}

export interface UpdateProjectBody {
	name?: string;
	zipCode?: string;
	currentStep?: StepId;
	activeGroupId?: string;
	status?: "pending" | "archived";
}
