"use client";

import {
	getDefaultToneForVisualStyle,
	normalizeVideoVisualStyle,
} from "@framly/shared";
import { XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import {
	ProjectBriefForm,
	type ProjectBriefValues,
} from "@/components/videos/ProjectBriefForm";
import { ProjectStepHeader } from "@/components/videos/ProjectStepHeader";
import {
	ProjectProductionSettingsForm,
	type ProjectProductionSettingsValues,
} from "@/components/videos/ProjectProductionSettingsForm";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { FinalVideoStep } from "@/components/videos/steps/FinalVideoStep";
import { ImagesStep } from "@/components/videos/steps/ImagesStep";
import { ScenesStep } from "@/components/videos/steps/ScenesStep";
import { StoryboardStep } from "@/components/videos/steps/StoryboardStep";
import { VideosStep } from "@/components/videos/steps/VideosStep";
import { apiClient } from "@/lib/api-client";
import { useProjectWizardContext } from "./ProjectWizardProvider";
import { inferTargetDurationSeconds } from "./videoWizard.utils";

export function ProjectWizardContent() {
	const router = useRouter();
	const wizard = useProjectWizardContext();
	const [isSubmittingProductionSettings, setIsSubmittingProductionSettings] =
		useState(false);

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
	const isVlogFormat =
		project.briefAnalysis?.format === "vlog" ||
		project.briefAnalysis?.cameraMode === "phone_vlog";
	const isReadOnlyBrief = wizard.isPromptReviewMode;
	const maxNavigableStep = wizard.projectStep;
	const isWizardStepClickable = (index: number) => index + 1 <= maxNavigableStep;
	const handleWizardStepClick = (index: number) => {
		const targetStep = (index + 1) as 1 | 2 | 3 | 4 | 5 | 6;
		if (targetStep <= maxNavigableStep) {
			wizard.setDisplayStep(targetStep);
		}
	};
	const initialProductionSettings: ProjectProductionSettingsValues = {
		template: project.template,
		language: project.language || "fr",
		outputLanguages: project.outputLanguages?.length
			? project.outputLanguages
			: [project.language || "fr"],
		audioMode: isVlogFormat ? "none" : project.audioMode || "narration",
		voiceGender: project.voiceGender || "male",
		keepSourceAudioWhenAvailable:
			isVlogFormat ? true : project.keepSourceAudioWhenAvailable ?? false,
		subtitleEnabled: project.subtitleEnabled ?? true,
		lowQuality: project.lowQuality ?? false,
		ambienceTrackId: project.ambienceTrackId ?? null,
	};

	async function handleBriefSubmit(values: ProjectBriefValues) {
		await wizard.handleRebuildVideo({
			prompt: values.prompt,
			template: project.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			outputLanguages: project.outputLanguages?.length
				? project.outputLanguages
				: [values.language],
			character: "none",
			visualStyle: normalizeVideoVisualStyle(values.visualStyle),
			tone:
				project.tone || getDefaultToneForVisualStyle(values.visualStyle),
			audioMode: isVlogFormat ? "none" : project.audioMode || "narration",
			voiceGender: project.voiceGender || "male",
			keepSourceAudioWhenAvailable:
				isVlogFormat ? true : project.keepSourceAudioWhenAvailable ?? false,
			subtitleEnabled: project.subtitleEnabled ?? true,
			lowQuality: project.lowQuality ?? false,
			ambienceTrackId: project.ambienceTrackId ?? null,
		});
	}

	async function handleProductionSettingsSubmit(
		values: ProjectProductionSettingsValues,
	) {
		const shouldRegenerateStoryboard =
			project.status === "setup_draft" ||
			values.template !== project.template ||
			values.lowQuality !== (project.lowQuality ?? false);

		setIsSubmittingProductionSettings(true);
		try {
			await apiClient.patch(
				`/projects/${project.id}/setup`,
				values as unknown as Record<string, unknown>,
			);

			if (shouldRegenerateStoryboard) {
				await apiClient.post(`/projects/${project.id}/storyboard/generate`, {});
			}

			await wizard.refresh();
			wizard.setDisplayStep(2);
		} catch {
			toast.error(wizard.copy.page.toasts.decomposeError);
		} finally {
			setIsSubmittingProductionSettings(false);
		}
	}

	let body = null;

	switch (wizard.displayStep) {
		case 0:
			body = (
				<ProjectBriefForm
					initialValues={{
						prompt: project.prompt,
						language: project.language || "fr",
						visualStyle: normalizeVideoVisualStyle(project.briefAnalysis?.visualStyle ?? 'none'),
						targetDurationSeconds: inferTargetDurationSeconds(project),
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
					stepperActiveIndex={0}
					stepperSteps={wizard.stepperSteps}
					secondaryAction={
						wizard.isPromptReviewMode ? (
							<div className="flex gap-2">
								<Button onClick={() => wizard.setDisplayStep(1)}>
									{wizard.copy.page.openProductionSettings}
								</Button>
								<Button onClick={() => wizard.setDisplayStep(wizard.currentProjectStep)}>
									{wizard.copy.page.returnToCurrentStep}
								</Button>
							</div>
						) : (
							<Button onClick={() => wizard.setDisplayStep(1)}>
								{wizard.copy.page.openProductionSettings}
							</Button>
						)
					}
					onSubmit={handleBriefSubmit}
				/>
			);
			break;
		case 1:
			body = (
				<ProjectProductionSettingsForm
					initialValues={initialProductionSettings}
					title={wizard.copy.page.productionSettingsTitle}
					subtitle={
						project.status === "setup_draft"
							? wizard.copy.page.productionSettingsSubtitle
							: wizard.copy.page.productionSettingsReviewSubtitle
					}
					showHeader={false}
					submitLabel={
						project.status === "setup_draft"
							? wizard.copy.page.generateScenes
							: wizard.copy.storyboardStep.continue
					}
					submitLoadingLabel={
						project.status === "setup_draft"
							? wizard.copy.page.updatingStoryboardFromSettings
							: wizard.copy.page.savingProductionSettings
					}
					isLoading={isSubmittingProductionSettings}
					prompt={project.prompt}
					tone={project.tone}
					visualStyle={project.briefAnalysis?.visualStyle ?? 'none'}
					preferNoNarration={isVlogFormat}
					stepperActiveIndex={0}
					stepperSteps={wizard.stepperSteps}
					creditLabel={
						project.status === "setup_draft"
							? wizard.copy.videoSetup.creditLabel
							: undefined
					}
					onSubmit={handleProductionSettingsSubmit}
				/>
			);
			break;
		case 2:
			body = (
				<StoryboardStep
					scenes={wizard.editableStoryboardScenes}
					targetDurationSeconds={wizard.storyboardTargetDuration}
					isLoading={wizard.isDecomposing}
					onBack={() => wizard.setDisplayStep(1)}
					onContinue={wizard.handleStoryboardContinue}
					onChangeScene={wizard.updatePendingStoryboardScene}
					onAddScene={wizard.addPendingStoryboardScene}
					onRemoveScene={wizard.removePendingStoryboardScene}
					onMoveScene={wizard.movePendingStoryboardScene}
					continueDisabledOverride={!wizard.isStoryboardReady}
				/>
			);
			break;
		case 3:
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
					onMoveScene={wizard.moveEditableScene}
					onBlurScene={() => {
						if (wizard.pendingScenes && wizard.hasLocalDraftChangesUpTo(1)) {
							wizard
								.saveSceneDraft(wizard.pendingScenes, 1)
								.catch(() => {
									toast.error(wizard.copy.page.toasts.saveScenesError);
								});
						}
					}}
					onGenerateAudio={wizard.handleGenerateAudio}
				/>
			);
			break;
		case 4:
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
						wizard.setDisplayStep(5);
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
					onMoveScene={wizard.moveEditableScene}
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
		case 5:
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
					onMoveScene={wizard.moveEditableScene}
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
		<div className="mx-auto w-full px-2 py-4 sm:px-4 sm:py-6 lg:py-8">
			<div className="flex min-w-0 flex-col gap-6">
				{wizard.displayStep !== 0 ? (
					<ProjectStepHeader
						activeIndex={
							wizard.isReviewMode
								? wizard.currentStepMeta.activeIndex
								: wizard.localizedStepMeta.activeIndex
						}
						steps={wizard.stepperSteps}
						title={wizard.localizedStepMeta.title}
						subtitle={wizard.localizedStepMeta.subtitle}
						onStepClick={handleWizardStepClick}
						isStepClickable={isWizardStepClickable}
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
			</div>

			<MediaPreviewModal
				preview={wizard.preview}
				onClose={() => wizard.setPreview(null)}
			/>
		</div>
	);
}
