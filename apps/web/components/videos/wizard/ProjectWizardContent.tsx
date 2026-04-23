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
import { ProjectSetupForm } from "@/components/videos/ProjectSetupForm";
import { ProjectStepHeader } from "@/components/videos/ProjectStepHeader";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { FinalVideoStep } from "@/components/videos/steps/FinalVideoStep";
import { ImagesStep } from "@/components/videos/steps/ImagesStep";
import { ScenesStep } from "@/components/videos/steps/ScenesStep";
import { StoryboardStep } from "@/components/videos/steps/StoryboardStep";
import { VideosStep } from "@/components/videos/steps/VideosStep";
import { useProjectWizardContext } from "./ProjectWizardProvider";
import { inferTargetDurationSeconds } from "./videoWizard.utils";

export function ProjectWizardContent() {
	const router = useRouter();
	const wizard = useProjectWizardContext();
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
				<Typography variant="h3">
					{wizard.copy.page.loadProjectError}
				</Typography>
				<Typography color="muted">{wizard.error}</Typography>
			</div>
		);
	}

	if (!wizard.project) {
		return (
			<div className="mx-auto mt-6 flex max-w-2xl flex-col gap-4">
				{["one", "two", "three", "four"].map((placeholderId) => (
					<ScenePlaceholder key={placeholderId} />
				))}
			</div>
		);
	}

	const project = wizard.project;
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
						onMoveScene={wizard.movePendingStoryboardScene}
						continueDisabledOverride={!wizard.isStoryboardReady}
					/>
				);
			} else {
				body = (
					<ProjectSetupForm
						initialValues={{
							prompt: project.prompt,
							template: project.template,
							targetDurationSeconds: inferTargetDurationSeconds(project),
							language: project.language || "fr",
							outputLanguages: project.outputLanguages?.length
								? project.outputLanguages
								: [project.language || "fr"],
							character: "none",
							visualStyle: normalizeVideoVisualStyle(project.visualStyle),
							tone:
								project.tone ||
								getDefaultToneForVisualStyle(project.visualStyle),
							audioMode: project.audioMode || "narration",
							voiceGender: project.voiceGender || "male",
							keepSourceAudioWhenAvailable:
								project.keepSourceAudioWhenAvailable ?? false,
							subtitleEnabled: project.subtitleEnabled ?? true,
							lowQuality: project.lowQuality ?? false,
							ambienceTrackId: project.ambienceTrackId ?? null,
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
						stepperSteps={wizard.stepperSteps}
						secondaryAction={
							showBriefFromStoryboard ? (
								<Button onClick={() => setShowBriefFromStoryboard(false)}>
									{wizard.copy.page.returnToCurrentStep}
								</Button>
							) : wizard.isPromptReviewMode ? (
								<Button onClick={() => wizard.setDisplayStep(1)}>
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
					projectId={project.id}
					scenes={wizard.editableScenes}
					hasNarration={wizard.hasNarration}
					subtitleEnabled={project.subtitleEnabled ?? true}
					narrationLanguage={project.language}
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
					onBlurScene={() => {
						if (wizard.pendingScenes && wizard.hasLocalDraftChangesUpTo(1)) {
							wizard.saveSceneDraft(wizard.pendingScenes, 1).catch(() => {});
						}
					}}
					onGenerateAudio={wizard.handleGenerateAudio}
				/>
			);
			break;
		case 2:
			body = (
				<ImagesStep
					scenes={wizard.scenesToRender}
					imagePrompts={wizard.imagePrompts}
					projectId={project.id}
					optimisticGeneratingIndexes={wizard.optimisticImageGeneratingIndexes}
					erroredImagesCount={wizard.erroredImagesCount}
					allImageScenesErrored={wizard.allImageScenesErrored}
					allImagesReady={wizard.allImagesReady}
					missingImagesCount={wizard.missingImagesCount}
					staleImagesCount={wizard.staleImagesCount}
					isGeneratingMissingImages={wizard.isGeneratingMissingImages}
					isGenerationBusy={wizard.isImageGenerationBusy}
					isCancellingGeneration={wizard.isCancellingGeneration}
					isReviewMode={wizard.isReviewMode}
					regeneratingCount={wizard.regeneratingCount}
					useSingleImage={wizard.usesSingleImage}
					onBack={wizard.handleBack}
					onContinue={async () => {
						try {
							if (wizard.hasLocalDraftChangesUpTo(2)) {
								await wizard.saveSceneDraft(
									wizard.buildSceneDraftPayload(
										project.scenes,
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
					onImagePromptBlur={() => {
						if (wizard.hasLocalDraftChangesUpTo(2)) {
							wizard
								.saveSceneDraft(
									wizard.buildSceneDraftPayload(
										project.scenes,
										wizard.imagePrompts,
										wizard.videoPrompts,
									),
									2,
								)
								.catch(() => {});
						}
					}}
					onRegenerationStart={wizard.handleRegenerationStart}
					onRegenerationEnd={wizard.handleRegenerationEnd}
					onAssetUploaded={wizard.refresh}
					onPreview={wizard.openPreview}
				/>
			);
			break;
		case 3:
			body = (
				<VideosStep
					scenes={wizard.scenesToRender}
					videoPrompts={wizard.videoPrompts}
					projectId={project.id}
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
					onVideoPromptBlur={() => {
						if (wizard.hasLocalDraftChangesUpTo(3)) {
							wizard
								.saveSceneDraft(
									wizard.buildSceneDraftPayload(
										project.scenes,
										wizard.imagePrompts,
										wizard.videoPrompts,
									),
									3,
								)
								.catch(() => {});
						}
					}}
					onRegenerationStart={wizard.handleRegenerationStart}
					onRegenerationEnd={wizard.handleRegenerationEnd}
					onAssetUploaded={wizard.refresh}
					onPreview={wizard.openPreview}
				/>
			);
			break;
		default:
			body = (
				<FinalVideoStep
					project={project}
					isAssembling={wizard.isFinalStepBusy}
					isAssemblyReady={project.status === "videos_ready"}
					isRetryingAssembly={wizard.isRetryingAssembly}
					onBack={wizard.handleBack}
					onNewVideo={() => router.push("/projects/new")}
					onRegenerateVideo={wizard.handleAssemble}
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
				<ProjectStepHeader
					activeIndex={1}
					steps={wizard.stepperSteps}
					title={wizard.copy.storyboardStep.title}
					subtitle={wizard.copy.storyboardStep.subtitle}
				/>
			) : wizard.displayStep !== 0 ? (
				<ProjectStepHeader
					activeIndex={
						wizard.isReviewMode
							? wizard.currentStepMeta.activeIndex
							: wizard.localizedStepMeta.activeIndex
					}
					steps={wizard.stepperSteps}
					title={wizard.localizedStepMeta.title}
					subtitle={wizard.localizedStepMeta.subtitle}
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
