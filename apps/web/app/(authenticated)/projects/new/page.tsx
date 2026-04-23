"use client";

import type { TargetDurationOption, VideoCharacter } from "@framly/shared";
import { getDefaultToneForVisualStyle, getVideoUiCopy } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateProject } from "@/components/dashboard/hooks/useCreateProject";
import {
	ProjectSetupForm,
	type ProjectSetupValues,
} from "@/components/videos/ProjectSetupForm";
import { useLanguage } from "@/context/LanguageContext";

export default function NewProjectPage() {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const searchParams = useSearchParams();
	const { createStoryboardProject, isCreating: isLoading } = useCreateProject();

	const initialValues: ProjectSetupValues = {
		prompt: searchParams.get("prompt") ?? "",
		template:
			(searchParams.get("template") as ProjectSetupValues["template"]) ??
			"cinema",
		targetDurationSeconds: 30 as TargetDurationOption,
		language,
		outputLanguages: [language],
		character: "none" as VideoCharacter,
		visualStyle: "none",
		tone: getDefaultToneForVisualStyle("none"),
		audioMode: "narration",
		voiceGender: "male",
		keepSourceAudioWhenAvailable: false,
		subtitleEnabled: true,
		lowQuality: false,
		ambienceTrackId: null,
	};

	async function handleGenerateStoryboard(values: ProjectSetupValues) {
		await createStoryboardProject(values);
	}

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-8">
				<ProjectSetupForm
					initialValues={initialValues}
					title={copy.page.newProjectTitle}
					subtitle={copy.page.newProjectSubtitle}
					submitLabel={copy.page.generateScenes}
					submitLoadingLabel={copy.page.generatingScenes}
					isLoading={isLoading}
					requireVibeSelection
					onSubmit={handleGenerateStoryboard}
				/>
			</div>
		</div>
	);
}
