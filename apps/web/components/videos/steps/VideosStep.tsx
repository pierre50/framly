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
	primaryAction: "generate" | "regenerate" | "continue";
	isReady: boolean;
	missingVideosCount: number;
	staleVideosCount: number;
	isGeneratingMissingVideos: boolean;
	isGenerationBusy: boolean;
	isCancellingGeneration?: boolean;
	isReviewMode: boolean;
	regeneratingCount: number;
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
	primaryAction,
	isReady,
	missingVideosCount,
	staleVideosCount,
	isGeneratingMissingVideos,
	isGenerationBusy,
	isCancellingGeneration = false,
	isReviewMode,
	regeneratingCount,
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
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const isSceneInteractionLocked = isGenerationBusy || regeneratingCount > 0;
	const primaryActionLabel =
		primaryAction === "regenerate"
			? copy.videosStep.regenerate
			: primaryAction === "generate"
				? copy.videosStep.generate
				: copy.videosStep.continue;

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
						disableGeneration={isSceneInteractionLocked}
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
							disabled={isSceneInteractionLocked}
						>
							{copy.videosStep.generateMissing(missingVideosCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.videosStep.notice}
					</Typography>
				</VideoPhaseNotice>
			) : staleVideosCount > 0 ? (
				<VideoPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.videosStep.staleNotice(staleVideosCount)}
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
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
							{copy.videosStep.resumeCurrentStep}
						</Button>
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
				continueLabel={isReviewMode ? undefined : primaryActionLabel}
				continueDisabled={
					isReviewMode
						? undefined
						: !isReady || regeneratingCount > 0 || isGenerationBusy
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
