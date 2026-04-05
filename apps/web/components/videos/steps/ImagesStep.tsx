"use client";

import type { VideoScene } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { VideoStepFooter } from "./VideoStepFooter";

interface ImagesStepProps {
	scenes: VideoScene[];
	imagePrompts: string[];
	videoId: string;
	optimisticGeneratingIndexes: Set<number>;
	allScenesErrored: boolean;
	allImagesReady: boolean;
	missingImagesCount: number;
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
						isReadOnly={isReviewMode}
						disableGeneration={isGenerationBusy}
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
							disabled={isGenerationBusy}
						>
							Generer les {missingImagesCount} images manquantes
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						Lance en un clic toutes les scenes encore sans image.
					</Typography>
				</VideoPhaseNotice>
			) : allImagesReady && !allScenesErrored ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						Regenerer seulement les images a corriger puis lance les videos.
					</Typography>
				</VideoPhaseNotice>
			) : null}

			{allScenesErrored ? (
				<VideoPhaseNotice tone="danger">
					<Typography variant="sm" className="text-destructive">
						Toutes les scenes ont echoue. Corrige un prompt puis relance scene
						par scene.
					</Typography>
				</VideoPhaseNotice>
			) : null}

			<VideoStepFooter
				isFirstStep={false}
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
							Revenir a l'etape en cours
						</Button>
					) : onCancelGeneration ? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelGeneration}
							loading={isCancellingGeneration}
						>
							Annuler
						</Button>
					) : undefined
				}
				continueLabel="Valider et continuer"
				continueDisabled={
					!allImagesReady ||
					allScenesErrored ||
					regeneratingCount > 0 ||
					isGenerationBusy
				}
				onContinue={onContinue}
			/>
		</>
	);
}
