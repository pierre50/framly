"use client";

import type { VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { ProjectPhaseNotice } from "@/components/videos/ProjectPhaseNotice";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";

interface ImagesStepProps {
	scenes: VideoScene[];
	imagePrompts: string[];
	projectId: string;
	optimisticGeneratingIndexes: Set<number>;
	erroredImagesCount: number;
	allImageScenesErrored: boolean;
	allImagesReady: boolean;
	missingImagesCount: number;
	staleImagesCount: number;
	isGeneratingMissingImages: boolean;
	isGenerationBusy: boolean;
	isCancellingGeneration?: boolean;
	isReviewMode: boolean;
	regeneratingCount: number;
	onBack: () => void;
	onContinue: () => void;
	onCancelGeneration?: () => void;
	onGenerateMissingImages: () => void;
	onResumeCurrentStep: () => void;
	onImagePromptChange: (index: number, value: string) => void;
	onImagePromptBlur?: () => void;
	onRegenerationStart: (index: number) => void;
	onRegenerationEnd: () => void;
	onAssetUploaded?: () => Promise<void> | void;
	onPreview: (
		url: string,
		type: "image" | "video",
		label: string,
		sceneIndex?: number,
	) => void;
}

export function ImagesStep({
	scenes,
	imagePrompts,
	projectId,
	optimisticGeneratingIndexes,
	erroredImagesCount,
	allImageScenesErrored,
	allImagesReady,
	missingImagesCount,
	staleImagesCount,
	isGeneratingMissingImages,
	isGenerationBusy,
	isCancellingGeneration = false,
	isReviewMode,
	regeneratingCount,
	onBack,
	onContinue,
	onCancelGeneration,
	onGenerateMissingImages,
	onResumeCurrentStep,
	onImagePromptChange,
	onImagePromptBlur,
	onRegenerationStart,
	onRegenerationEnd,
	onAssetUploaded,
	onPreview,
}: ImagesStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const activeImageCount = scenes.filter(
		(scene, index) =>
			optimisticGeneratingIndexes.has(index) ||
			scene.status === "generating_image",
	).length;
	const displayedActiveImageCount = Math.max(activeImageCount, regeneratingCount);
	const readyImageCount = scenes.filter(
		(scene) => Boolean(scene.imageUrl) && !scene.imageStale,
	).length;
	const pendingImageGenerationCount = missingImagesCount + staleImagesCount;

	return (
		<>
			{isGenerationBusy || regeneratingCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.progress(
							readyImageCount,
							scenes.length,
							displayedActiveImageCount,
						)}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<SceneGenerationCard
						key={scene.id}
						scene={scene}
						index={index}
						projectId={projectId}
						phase="image"
						promptValue={imagePrompts[index] ?? scene.imagePrompt}
						isReadOnly={false}
						disableGeneration={
							isCancellingGeneration ||
							isGenerationBusy ||
							regeneratingCount > 0 ||
							optimisticGeneratingIndexes.has(index) ||
							scene.status === "generating_image"
						}
						isGeneratingOverride={optimisticGeneratingIndexes.has(index)}
						onPromptChange={(value) => onImagePromptChange(index, value)}
						onPromptBlur={onImagePromptBlur}
						onRegenerationStart={onRegenerationStart}
						onRegenerationEnd={onRegenerationEnd}
						onAssetUploaded={onAssetUploaded}
						onPreview={onPreview}
					/>
				))}
			</div>

			{pendingImageGenerationCount > 0 && !isReviewMode ? (
				<ProjectPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateMissingImages}
							loading={isGeneratingMissingImages}
							disabled={isGenerationBusy}
						>
							{copy.imagesStep.generatePending(pendingImageGenerationCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.notice}
					</Typography>
				</ProjectPhaseNotice>
			) : staleImagesCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.staleNotice(staleImagesCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : allImagesReady && !allImageScenesErrored ? (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.imagesStep.readyNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			{erroredImagesCount > 0 ? (
				<ProjectPhaseNotice tone="danger">
					<Typography variant="sm" className="text-destructive">
						{copy.imagesStep.errorNotice(erroredImagesCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			<ProjectStepFooter
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button variant="outline" onClick={onResumeCurrentStep}>
							{copy.imagesStep.resumeCurrentStep}
						</Button>
					) : onCancelGeneration ? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelGeneration}
							loading={isCancellingGeneration}
						>
							{copy.imagesStep.cancel}
						</Button>
					) : undefined
				}
				continueLabel={isReviewMode ? undefined : copy.imagesStep.continue}
				continueDisabled={
					isReviewMode
						? undefined
						: !allImagesReady ||
							allImageScenesErrored ||
							regeneratingCount > 0 ||
							isGenerationBusy
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
