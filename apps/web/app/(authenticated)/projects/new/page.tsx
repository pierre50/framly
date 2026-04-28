"use client";

import { getVideoUiCopy } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateProject } from "@/components/dashboard/hooks/useCreateProject";
import {
	ProjectBriefForm,
	type ProjectBriefValues,
} from "@/components/videos/ProjectBriefForm";
import { useLanguage } from "@/context/LanguageContext";

export default function NewProjectPage() {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const searchParams = useSearchParams();
	const { createProjectDraft, isCreating: isLoading } = useCreateProject();

	const initialValues: ProjectBriefValues = {
		prompt: searchParams.get("prompt") ?? "",
		language,
		visualStyle: "none",
		targetDurationSeconds: 30,
	};

	async function handleCreateDraft(values: ProjectBriefValues) {
		await createProjectDraft(values);
	}

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-8">
				<ProjectBriefForm
					initialValues={initialValues}
					title={copy.page.newProjectTitle}
					subtitle={copy.page.newProjectSubtitle}
					showStepper={false}
					submitLabel={copy.page.createDraft}
					submitLoadingLabel={copy.page.creatingDraft}
					isLoading={isLoading}
					hideDirectionSelection
					onSubmit={handleCreateDraft}
				/>
			</div>
		</div>
	);
}
