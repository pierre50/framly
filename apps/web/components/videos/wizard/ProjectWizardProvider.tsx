"use client";

import {
	createContext,
	type ReactNode,
	useContext,
} from "react";
import { useProjectWizardController } from "./useProjectWizardController";

type ProjectWizardController = ReturnType<typeof useProjectWizardController>;

const ProjectWizardContext = createContext<ProjectWizardController | null>(null);

export function ProjectWizardProvider({
	projectId,
	children,
}: {
	projectId: string;
	children: ReactNode;
}) {
	const controller = useProjectWizardController(projectId);

	return (
		<ProjectWizardContext.Provider value={controller}>
			{children}
		</ProjectWizardContext.Provider>
	);
}

export function useProjectWizardContext() {
	const context = useContext(ProjectWizardContext);
	if (!context) {
		throw new Error("useProjectWizardContext must be used within ProjectWizardProvider");
	}
	return context;
}
