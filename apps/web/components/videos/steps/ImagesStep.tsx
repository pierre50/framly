"use client";

import type { VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface ImagesStepProps {
	scenes: VideoScene[];
	imagePrompts: string[];
	videoId: string;
	optimisticGeneratingIndexes: Set<number>;
	allScenesErrored: boolean;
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
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function ImagesStep({
	scenes,
	imagePrompts,
	videoId,
	optimisticGeneratingIndexes,
	allScenesErrored,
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
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: ImagesStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const isSceneInteractionLocked = isGenerationBusy || regeneratingCount > 0;

	return (
		<>
			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<SceneGenerationCard
						key={scene.id}
						scene={scene}
						index={index}
						videoId={videoId}
						phase="image"
						promptValue={imagePrompts[index] ?? scene.imagePrompt}
						isReadOnly={false}
						disableGeneration={isSceneInteractionLocked}
						isGeneratingOverride={optimisticGeneratingIndexes.has(index)}
						onPromptChange={(value) => onImagePromptChange(index, value)}
						onRegenerationStart={onRegenerationStart}
						onRegenerationEnd={onRegenerationEnd}
						onPreview={onPreview}
					/>
				))}
			</div>

			{missingImagesCount > 0 && !isReviewMode ? (
				<VideoPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateMissingImages}
							loading={isGeneratingMissingImages}
							disabled={isSceneInteractionLocked}
						>
							{copy.imagesStep.generateMissing(missingImagesCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.notice}
					</Typography>
				</VideoPhaseNotice>
			) : staleImagesCount > 0 ? (
				<VideoPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.staleNotice(staleImagesCount)}
					</Typography>
				</VideoPhaseNotice>
			) : allImagesReady && !allScenesErrored ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.imagesStep.readyNotice}
					</Typography>
				</VideoPhaseNotice>
			) : null}

			{allScenesErrored ? (
				<VideoPhaseNotice tone="danger">
					<Typography variant="sm" className="text-destructive">
						{copy.imagesStep.errorNotice}
					</Typography>
				</VideoPhaseNotice>
			) : null}

			<VideoStepFooter
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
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
							allScenesErrored ||
							regeneratingCount > 0 ||
							isGenerationBusy
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
