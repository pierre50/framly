"use client";

import type { VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { useLanguage } from "@/context/LanguageContext";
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
	onReassemble?: () => void;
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
	onReassemble,
	onVideoPromptChange,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: VideosStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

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
						isReadOnly={false}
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
							{copy.videosStep.generateMissing(missingVideosCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.videosStep.notice}
					</Typography>
				</VideoPhaseNotice>
			) : isReady ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.videosStep.readyNotice}
					</Typography>
				</VideoPhaseNotice>
			) : null}

			<VideoStepFooter
				isFirstStep={false}
				onBack={onBack}
				actions={
					isReviewMode ? (
						onReassemble ? (
							<Button onClick={onReassemble}>
								{copy.videosStep.reassemble}
							</Button>
						) : (
							<Button onClick={onResumeCurrentStep}>
								{copy.videosStep.resumeCurrentStep}
							</Button>
						)
					) : onCancelGeneration ? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelGeneration}
							loading={isCancellingGeneration}
						>
							{copy.videosStep.cancel}
						</Button>
					) : undefined
				}
				continueLabel={isReviewMode ? undefined : copy.videosStep.continue}
				continueDisabled={
					isReviewMode ? undefined : !isReady || isGenerationBusy
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
