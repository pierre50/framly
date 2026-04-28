"use client";

import { API_ERROR_CODES, getVideoUiCopy } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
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
	const [promptErrorMessage, setPromptErrorMessage] = useState<string | null>(
		null,
	);

	const initialValues: ProjectBriefValues = {
		prompt: searchParams.get("prompt") ?? "",
		language,
		visualStyle: "none",
		targetDurationSeconds: 30,
	};

	async function handleCreateDraft(values: ProjectBriefValues) {
		setPromptErrorMessage(null);
		try {
			await createProjectDraft(values);
		} catch (error) {
			const errorCode =
				error instanceof Error && "code" in error
					? (error as Error & { code?: string }).code
					: undefined;
			if (errorCode === API_ERROR_CODES.invalidVideoBrief) {
				setPromptErrorMessage(
					error instanceof Error ? error.message : copy.page.creatingDraft,
				);
			}
		}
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
					promptErrorMessage={promptErrorMessage}
					onPromptEdited={() => setPromptErrorMessage(null)}
					onSubmit={handleCreateDraft}
				/>
			</div>
		</div>
	);
}
