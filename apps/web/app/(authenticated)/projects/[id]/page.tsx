"use client";

import { use } from "react";
import { ProjectWizardContent } from "@/components/videos/wizard/ProjectWizardContent";
import { ProjectWizardProvider } from "@/components/videos/wizard/ProjectWizardProvider";

export default function ProjectPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);

	return (
		<ProjectWizardProvider projectId={id}>
			<ProjectWizardContent />
		</ProjectWizardProvider>
	);
}
