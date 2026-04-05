"use client";

import type { VideoScene } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { VideoStepFooter } from "./VideoStepFooter";

interface VideosStepProps {
	scenes: VideoScene[];
	videoPrompts: string[];
	videoId: string;
	optimisticGeneratingIndexes: Set<number>;
	isReady: boolean;
	missingVideosCount: number;
	isGeneratingMissingVideos: boolean;
	isGenerationBusy: boolean;
	isCancellingGeneration?: boolean;
	isReviewMode: boolean;
	onBack: () => void;
	onContinue: () => void;
	onCancelGeneration?: () => void;
	onGenerateMissingVideos: () => void;
	onResumeCurrentStep: () => void;
	onVideoPromptChange: (index: number, value: string) => void;
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function VideosStep({
	scenes,
	videoPrompts,
	videoId,
	optimisticGeneratingIndexes,
	isReady,
	missingVideosCount,
	isGeneratingMissingVideos,
	isGenerationBusy,
	isCancellingGeneration = false,
	isReviewMode,
	onBack,
	onContinue,
	onCancelGeneration,
	onGenerateMissingVideos,
	onResumeCurrentStep,
	onVideoPromptChange,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: VideosStepProps) {
	return (
		<>
			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<SceneGenerationCard
						key={scene.id}
						scene={scene}
						index={index}
						videoId={videoId}
						phase="video"
						promptValue={videoPrompts[index] ?? scene.videoPrompt}
						isReadOnly={isReviewMode}
						disableGeneration={isGenerationBusy}
						isGeneratingOverride={optimisticGeneratingIndexes.has(index)}
						onPromptChange={(value) => onVideoPromptChange(index, value)}
						onRegenerationStart={onRegenerationStart}
						onRegenerationEnd={onRegenerationEnd}
						onPreview={onPreview}
					/>
				))}
			</div>

			{missingVideosCount > 0 && !isReviewMode ? (
				<VideoPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateMissingVideos}
							loading={isGeneratingMissingVideos}
							disabled={isGenerationBusy}
						>
							Generer les {missingVideosCount} videos manquantes
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						Lance en un clic toutes les scenes encore sans video.
					</Typography>
				</VideoPhaseNotice>
			) : isReady ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						Previsualise les clips avant de lancer l'assemblage.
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
				continueDisabled={!isReady || isGenerationBusy}
				onContinue={onContinue}
			/>
		</>
	);
}
