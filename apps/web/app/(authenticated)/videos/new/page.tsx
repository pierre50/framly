"use client";

import type {
	TargetDurationOption,
	VideoCharacter,
	VideoTone,
} from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import {
	VideoSetupForm,
	type VideoSetupValues,
} from "@/components/videos/VideoSetupForm";

export default function NewVideoPage() {
	const searchParams = useSearchParams();
	const { createVideo, isCreating } = useCreateVideo();

	const isLoading = isCreating;
	const initialValues: VideoSetupValues = {
		prompt: searchParams.get("prompt") ?? "",
		template:
			(searchParams.get("template") as VideoSetupValues["template"]) ??
			"cinema",
		targetDurationSeconds: 30 as TargetDurationOption,
		language: "fr",
		character: "none" as VideoCharacter,
		tone: "serious" as VideoTone,
		visualStyle: "none",
		audioMode: "narration",
		subtitleEnabled: false,
		ambienceTrackId: null,
	};

	async function handleCreateVideo(values: VideoSetupValues) {
		await createVideo({
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});
	}

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-8">
				<VideoSetupForm
					initialValues={initialValues}
					title="Nouvelle video"
					subtitle="Choisis une vibe, decris ton idee, puis ajuste le rendu si besoin."
					submitLabel="Generer les scenes"
					submitLoadingLabel="Generation des scenes..."
					isLoading={isLoading}
					requireVibeSelection
					onSubmit={handleCreateVideo}
				/>
			</div>
		</div>
	);
}
