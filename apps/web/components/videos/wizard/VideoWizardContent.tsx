"use client";

import {
	getDefaultToneForVisualStyle,
	normalizeVideoVisualStyle,
} from "@framly/shared";
import { XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { FinalVideoStep } from "@/components/videos/steps/FinalVideoStep";
import { ImagesStep } from "@/components/videos/steps/ImagesStep";
import { ScenesStep } from "@/components/videos/steps/ScenesStep";
import { StoryboardStep } from "@/components/videos/steps/StoryboardStep";
import { VideosStep } from "@/components/videos/steps/VideosStep";
import { VideoSetupForm } from "@/components/videos/VideoSetupForm";
import { VideoStepHeader } from "@/components/videos/VideoStepHeader";
import { useVideoWizardContext } from "./VideoWizardProvider";
import { inferTargetDurationSeconds } from "./videoWizard.utils";

export function VideoWizardContent() {
	const router = useRouter();
	const wizard = useVideoWizardContext();
	const [showBriefFromStoryboard, setShowBriefFromStoryboard] = useState(false);

	useEffect(() => {
		if (wizard.displayStep !== 0 && showBriefFromStoryboard) {
			setShowBriefFromStoryboard(false);
		}
	}, [wizard.displayStep, showBriefFromStoryboard]);

	if (wizard.error) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 py-20">
				<XCircle className="h-10 w-10 text-destructive" />
				<Typography variant="h3">{wizard.copy.page.loadVideoError}</Typography>
				<Typography color="muted">{wizard.error}</Typography>
			</div>
		);
	}

	if (!wizard.video) {
		return (
			<div className="mx-auto mt-6 flex max-w-2xl flex-col gap-4">
				{["one", "two", "three", "four"].map((placeholderId) => (
					<ScenePlaceholder key={placeholderId} />
				))}
			</div>
		);
	}

	const video = wizard.video;
	const isReadOnlyBrief = wizard.isPromptReviewMode || showBriefFromStoryboard;

	let body = null;

	switch (wizard.displayStep) {
		case 0:
			if (wizard.hasStoryboardFlow && !showBriefFromStoryboard) {
				body = (
					<StoryboardStep
						scenes={wizard.editableStoryboardScenes}
						targetDurationSeconds={wizard.storyboardTargetDuration}
						isLoading={wizard.isDecomposing}
						onBack={() => setShowBriefFromStoryboard(true)}
						onContinue={wizard.handleStoryboardContinue}
						onChangeScene={wizard.updatePendingStoryboardScene}
						onAddScene={wizard.addPendingStoryboardScene}
						onRemoveScene={wizard.removePendingStoryboardScene}
						continueDisabledOverride={!wizard.isStoryboardReady}
					/>
				);
			} else {
				body = (
					<VideoSetupForm
						initialValues={{
							prompt: wizard.video.prompt,
							template: wizard.video.template,
							targetDurationSeconds: inferTargetDurationSeconds(wizard.video),
							language: wizard.video.language || "fr",
							character: wizard.video.character || "none",
							visualStyle: normalizeVideoVisualStyle(wizard.video.visualStyle),
							tone:
								wizard.video.tone ||
								getDefaultToneForVisualStyle(wizard.video.visualStyle),
							audioMode: wizard.video.audioMode || "narration",
							keepSourceAudioWhenAvailable:
								wizard.video.keepSourceAudioWhenAvailable ?? false,
							subtitleEnabled: wizard.video.subtitleEnabled ?? true,
							ambienceTrackId: wizard.video.ambienceTrackId ?? null,
						}}
						title={wizard.copy.page.editBriefTitle}
						subtitle={
							isReadOnlyBrief
								? wizard.copy.page.editBriefReviewSubtitle
								: wizard.copy.page.editBriefRegenerateSubtitle
						}
						submitLabel={wizard.copy.page.regenerateScenes}
						submitLoadingLabel={wizard.copy.page.regeneratingScenes}
						isLoading={wizard.isDecomposing}
						isReadOnly={isReadOnlyBrief}
						stepperActiveIndex={
							wizard.isPromptReviewMode ? wizard.currentStepMeta.activeIndex : 0
						}
						secondaryAction={
							showBriefFromStoryboard ? (
								<Button onClick={() => setShowBriefFromStoryboard(false)}>
									{wizard.copy.page.returnToCurrentStep}
								</Button>
							) : wizard.isPromptReviewMode ? (
								<Button
									onClick={() =>
										wizard.setDisplayStep(wizard.currentProjectStep)
									}
								>
									{wizard.copy.page.returnToCurrentStep}
								</Button>
							) : undefined
						}
						onSubmit={wizard.handleRebuildVideo}
					/>
				);
			}
			break;
		case 1:
			body = (
				<ScenesStep
					scenes={wizard.editableScenes}
					hasNarration={wizard.hasNarration}
					narrationLanguage={wizard.video.language}
					generatingIds={wizard.audioGeneratingIds}
					isEditable={true}
					isReviewMode={wizard.isReviewMode}
					isGeneratingAllAudio={wizard.isGeneratingAllAudio}
					isGenerationBusy={wizard.isAudioGenerationBusy}
					isCancellingGeneration={wizard.isCancellingGeneration}
					missingNarrationCount={wizard.missingPendingNarrationCount}
					invalidNarrationCount={wizard.invalidPendingNarrationCount}
					missingAudioCount={wizard.effectiveMissingPendingAudioCount}
					isStepReady={wizard.isPendingScenesStepReady}
					onBack={wizard.handleBack}
					onContinue={wizard.handleStep1Continue}
					onCancelGeneration={
						!wizard.isReviewMode && wizard.hasQueuedAudioGeneration
							? wizard.handleCancelQueuedGeneration
							: undefined
					}
					onGenerateAllAudio={wizard.handleGenerateAllAudio}
					onResumeCurrentStep={async () => {
						if (wizard.pendingScenes && wizard.hasLocalDraftChangesUpTo(1)) {
							try {
								await wizard.saveSceneDraft(wizard.pendingScenes, 1);
							} catch {
								toast.error(wizard.copy.page.toasts.saveScenesError);
							}
						}
						wizard.setDisplayStep(wizard.currentProjectStep);
					}}
					onChangeScene={wizard.updatePendingScene}
					onGenerateAudio={wizard.handleGenerateAudio}
				/>
			);
			break;
		case 2:
			body = (
				<ImagesStep
					scenes={wizard.scenesToRender}
					imagePrompts={wizard.imagePrompts}
					videoId={wizard.video.id}
					optimisticGeneratingIndexes={wizard.optimisticImageGeneratingIndexes}
					allScenesErrored={wizard.allScenesErrored}
					allImagesReady={wizard.allImagesReady}
					missingImagesCount={wizard.missingImagesCount}
					staleImagesCount={wizard.staleImagesCount}
					isGeneratingMissingImages={wizard.isGeneratingMissingImages}
					isGenerationBusy={wizard.isImageGenerationBusy}
					isCancellingGeneration={wizard.isCancellingGeneration}
					isReviewMode={wizard.isReviewMode}
					regeneratingCount={wizard.regeneratingCount}
					onBack={wizard.handleBack}
					onContinue={async () => {
						try {
							if (wizard.hasLocalDraftChangesUpTo(2)) {
								await wizard.saveSceneDraft(
									wizard.buildSceneDraftPayload(
										video.scenes,
										wizard.imagePrompts,
										wizard.videoPrompts,
									),
									2,
								);
							}
						} catch {
							toast.error(wizard.copy.page.toasts.saveScenesError);
							return;
						}
						wizard.setDisplayStep(3);
					}}
					onCancelGeneration={
						!wizard.isReviewMode && wizard.isGeneratingMissingImages
							? () => {
									wizard.imageBatchCancelRequestedRef.current = true;
								}
							: !wizard.isReviewMode && wizard.hasQueuedImageGeneration
								? wizard.handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingImages={wizard.handleGenerateMissingImages}
					onResumeCurrentStep={() =>
						wizard.setDisplayStep(wizard.currentProjectStep)
					}
					onImagePromptChange={wizard.handleImagePromptChange}
					onRegenerationStart={wizard.handleRegenerationStart}
					onRegenerationEnd={wizard.handleRegenerationEnd}
					onPreview={wizard.openPreview}
				/>
			);
			break;
		case 3:
			body = (
				<VideosStep
					scenes={wizard.scenesToRender}
					videoPrompts={wizard.videoPrompts}
					videoId={wizard.video.id}
					optimisticGeneratingIndexes={wizard.optimisticVideoGeneratingIndexes}
					primaryAction={wizard.videoPrimaryAction}
					isReady={wizard.isVideosStepReady}
					missingVideosCount={wizard.missingVideosCount}
					staleVideosCount={wizard.staleVideosCount}
					isGeneratingMissingVideos={wizard.isGeneratingMissingVideos}
					isGenerationBusy={wizard.isVideoGenerationBusy}
					isCancellingGeneration={wizard.isCancellingGeneration}
					isReviewMode={wizard.isReviewMode}
					regeneratingCount={wizard.regeneratingCount}
					onBack={wizard.handleBack}
					onContinue={wizard.handleVideoStepContinue}
					onCancelGeneration={
						!wizard.isReviewMode && wizard.isGeneratingMissingVideos
							? () => {
									wizard.videoBatchCancelRequestedRef.current = true;
								}
							: !wizard.isReviewMode && wizard.hasQueuedVideoGeneration
								? wizard.handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingVideos={wizard.handleGenerateMissingVideos}
					onResumeCurrentStep={() =>
						wizard.setDisplayStep(wizard.currentProjectStep)
					}
					onVideoPromptChange={wizard.handleVideoPromptChange}
					onRegenerationStart={wizard.handleRegenerationStart}
					onRegenerationEnd={wizard.handleRegenerationEnd}
					onPreview={wizard.openPreview}
				/>
			);
			break;
		default:
			body = (
				<FinalVideoStep
					video={wizard.video}
					isAssembling={wizard.isFinalStepBusy}
					isAssemblyReady={wizard.video.status === "videos_ready"}
					isRetryingAssembly={wizard.isRetryingAssembly}
					onBack={wizard.handleBack}
					onNewVideo={() => router.push("/videos/new")}
					onStartAssembly={wizard.handleAssemble}
					onRetryAssembly={wizard.handleRetryAssembly}
				/>
			);
			break;
	}

	return (
		<div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
			{wizard.displayStep === 0 &&
			wizard.hasStoryboardFlow &&
			!showBriefFromStoryboard ? (
				<VideoStepHeader
					activeIndex={1}
					title={wizard.copy.storyboardStep.title}
					subtitle={wizard.copy.storyboardStep.subtitle}
				/>
			) : wizard.displayStep !== 0 ? (
				<VideoStepHeader
					activeIndex={
						wizard.isReviewMode
							? wizard.currentStepMeta.activeIndex
							: wizard.localizedStepMeta.activeIndex
					}
					title={wizard.localizedStepMeta.title}
					subtitle={wizard.localizedStepMeta.subtitle}
					notice={
						wizard.isDraftMode && wizard.displayStep !== 5
							? wizard.copy.page.draftModeNotice(
									wizard.draftStepLabel ?? wizard.localizedStepMeta.title,
								)
							: undefined
					}
				/>
			) : null}

			{wizard.shouldShowTopErrorBanner ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
					<Typography variant="sm" className="text-destructive">
						{wizard.videoStatusMessage}
					</Typography>
				</div>
			) : null}

			{body}
			<MediaPreviewModal
				preview={wizard.preview}
				onClose={() => wizard.setPreview(null)}
			/>
		</div>
	);
}
