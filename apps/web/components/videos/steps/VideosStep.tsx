"use client";

import type { VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { ProjectPhaseNotice } from "@/components/videos/ProjectPhaseNotice";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";

interface VideosStepProps {
	scenes: VideoScene[];
	videoPrompts: string[];
	projectId: string;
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
	onVideoPromptBlur?: () => void;
	onMoveScene: (index: number, direction: "up" | "down") => void;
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

export function VideosStep({
	scenes,
	videoPrompts,
	projectId,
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
	onVideoPromptBlur,
	onMoveScene,
	onRegenerationStart,
	onRegenerationEnd,
	onAssetUploaded,
	onPreview,
}: VideosStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const activeVideoCount = scenes.filter(
		(scene, index) =>
			optimisticGeneratingIndexes.has(index) ||
			scene.status === "generating_video",
	).length;
	const displayedActiveVideoCount = Math.max(activeVideoCount, regeneratingCount);
	const readyVideoCount = scenes.filter(
		(scene) => Boolean(scene.videoUrl) && !scene.videoStale,
	).length;
	const pendingVideoGenerationCount = missingVideosCount + staleVideosCount;
	const primaryActionLabel =
		primaryAction === "regenerate"
			? copy.videosStep.regenerate
			: primaryAction === "generate"
				? copy.videosStep.generate
				: copy.videosStep.continue;

	return (
		<>
			{isGenerationBusy || regeneratingCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.videosStep.progress(
							readyVideoCount,
							scenes.length,
							displayedActiveVideoCount,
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
						sceneCount={scenes.length}
						projectId={projectId}
						phase="video"
						promptValue={videoPrompts[index] ?? scene.videoPrompt}
						isReadOnly={false}
						disableGeneration={
							isCancellingGeneration ||
							optimisticGeneratingIndexes.has(index) ||
							scene.status === "generating_video"
						}
						isGeneratingOverride={optimisticGeneratingIndexes.has(index)}
						onPromptChange={(value) => onVideoPromptChange(index, value)}
						onPromptBlur={onVideoPromptBlur}
						onMoveScene={onMoveScene}
						onRegenerationStart={onRegenerationStart}
						onRegenerationEnd={onRegenerationEnd}
						onAssetUploaded={onAssetUploaded}
						onPreview={onPreview}
					/>
				))}
			</div>

			{pendingVideoGenerationCount > 0 && !isReviewMode ? (
				<ProjectPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateMissingVideos}
							loading={isGeneratingMissingVideos}
							disabled={isCancellingGeneration}
						>
							{copy.videosStep.generatePending(pendingVideoGenerationCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.videosStep.notice}
					</Typography>
				</ProjectPhaseNotice>
			) : staleVideosCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.videosStep.staleNotice(staleVideosCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : isReady ? (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.videosStep.readyNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			<ProjectStepFooter
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button variant="outline" onClick={onResumeCurrentStep}>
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
