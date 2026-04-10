"use client";

import type { TargetDurationOption, VideoCharacter } from "@framly/shared";
import { getDefaultToneForVisualStyle, getVideoUiCopy } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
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
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();

	const isLoading = isCreating || isDecomposing;
	const initialValues: VideoSetupValues = {
		prompt: searchParams.get("prompt") ?? "",
		template:
			(searchParams.get("template") as VideoSetupValues["template"]) ??
			"cinema",
		targetDurationSeconds: 30 as TargetDurationOption,
		language: "fr",
		character: "none" as VideoCharacter,
		visualStyle: "none",
		subCategory: "auto",
			tone: getDefaultToneForVisualStyle("none"),
			audioMode: "narration",
			keepSourceAudioWhenAvailable: false,
			subtitleEnabled: true,
			ambienceTrackId: null,
	};

	async function handleGenerateStoryboard(values: VideoSetupValues) {
		const result = await decomposeScenes({
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			subCategory: values.subCategory,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});
		if (!result) return;
		await createStoryboardProject({
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			subCategory: values.subCategory,
			audioMode: values.audioMode,
			keepSourceAudioWhenAvailable: values.keepSourceAudioWhenAvailable,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
			decomposeTraceGroupId: result.traceGroupId,
			storyboardScenes: result.scenes.map((scene, index) => ({
				id: scene.id,
				order: index + 1,
				duration: scene.duration,
				brief: scene.narration,
			})),
		});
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
