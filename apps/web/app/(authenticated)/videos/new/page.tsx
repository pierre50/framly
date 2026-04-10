"use client";

import type {
	CreateStoryboardProjectBody,
	TargetDurationOption,
	VideoCharacter,
} from "@framly/shared";
import { getDefaultToneForVisualStyle, getVideoUiCopy } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { useGenerateStoryboard } from "@/components/dashboard/hooks/useGenerateStoryboard";
import {
	VideoSetupForm,
	type VideoSetupValues,
} from "@/components/videos/VideoSetupForm";
import { useLanguage } from "@/context/LanguageContext";

export default function NewVideoPage() {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const searchParams = useSearchParams();
	const { createStoryboardProject, isCreating } = useCreateVideo();
	const { generateStoryboard, isGeneratingStoryboard } =
		useGenerateStoryboard();

	const isLoading = isCreating || isGeneratingStoryboard;
	const initialValues: VideoSetupValues = {
		prompt: searchParams.get("prompt") ?? "",
		template:
			(searchParams.get("template") as VideoSetupValues["template"]) ??
			"cinema",
		targetDurationSeconds: 30 as TargetDurationOption,
		language: "fr",
		character: "none" as VideoCharacter,
		visualStyle: "none",
		tone: getDefaultToneForVisualStyle("none"),
		audioMode: "narration",
		keepSourceAudioWhenAvailable: false,
		subtitleEnabled: true,
		ambienceTrackId: null,
	};

	async function handleGenerateStoryboard(values: VideoSetupValues) {
		const proposal = await generateStoryboard({
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});
		if (!proposal) return;

		const payload: CreateStoryboardProjectBody = {
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
			decomposeTraceGroupId: proposal.traceGroupId,
			storyboardScenes: proposal.scenes,
		};
		await createStoryboardProject(payload);
	}

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-8">
				<VideoSetupForm
					initialValues={initialValues}
					title={copy.page.newVideoTitle}
					subtitle={copy.page.newVideoSubtitle}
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
