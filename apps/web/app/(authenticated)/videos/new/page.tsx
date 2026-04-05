"use client";

import type { SceneCountOption, VideoCharacter, VideoTone } from "@framly/shared";
import { useSearchParams } from "next/navigation";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
import {
	type VideoSetupValues,
	VideoSetupForm,
} from "@/components/videos/VideoSetupForm";

export default function NewVideoPage() {
	const searchParams = useSearchParams();
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();
	const { createVideo, isCreating } = useCreateVideo();

	const isLoading = isDecomposing || isCreating;
	const initialValues: VideoSetupValues = {
		prompt: searchParams.get("prompt") ?? "",
		template: (searchParams.get("template") as VideoSetupValues["template"]) ?? "educatif",
		sceneCount: 4 as SceneCountOption,
		language: "fr",
		character: "none" as VideoCharacter,
		tone: "humor" as VideoTone,
	};

	async function handleCreateVideo(values: VideoSetupValues) {
		const result = await decomposeScenes({
			prompt: values.prompt,
			template: values.template,
			sceneCount: values.sceneCount,
			language: values.language,
			character: values.character,
			tone: values.tone,
		});
		if (!result) return;

		await createVideo({
			prompt: values.prompt,
			template: values.template,
			language: values.language,
			character: values.character,
			scenes: result,
			tone: values.tone,
		});
	}

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-8">
				<VideoSetupForm
					initialValues={initialValues}
					title="Nouvelle video"
					subtitle="Decris ta video, choisis un style - on genere le reste."
					submitLabel="Generer les scenes"
					submitLoadingLabel="Generation des scenes..."
					isLoading={isLoading}
					onSubmit={handleCreateVideo}
				/>
			</div>
		</div>
	);
}
