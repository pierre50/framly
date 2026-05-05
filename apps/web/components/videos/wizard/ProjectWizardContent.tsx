"use client";

import { normalizeVideoVisualStyle } from "@framly/shared";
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
import { ScenesMediaStep } from "@/components/videos/steps/ScenesMediaStep";
import { StoryboardStep } from "@/components/videos/steps/StoryboardStep";
import { apiClient } from "@/lib/api-client";
import { useProjectWizardContext } from "./ProjectWizardProvider";
import { inferTargetDurationSeconds } from "./videoWizard.utils";

export function ProjectWizardContent() {
	const router = useRouter();
	const wizard = useProjectWizardContext();
	const [isSubmittingProductionSettings, setIsSubmittingProductionSettings] =
		useState(false);
	const [uploadingCharacterId, setUploadingCharacterId] = useState<
		string | null
	>(null);
	const [deletingReferenceImageId, setDeletingReferenceImageId] = useState<
		string | null
	>(null);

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
	const isWizardStepClickable = (index: number) =>
		index + 1 <= maxNavigableStep;
	const handleWizardStepClick = (index: number) => {
		const targetStep = (index + 1) as 1 | 2 | 3 | 4;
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
		keepSourceAudioWhenAvailable: isVlogFormat
			? true
			: (project.keepSourceAudioWhenAvailable ?? false),
		subtitleEnabled: project.subtitleEnabled ?? true,
		ambienceTrackId: project.ambienceTrackId ?? null,
		customAmbienceTrackId: project.customAmbienceTrackId ?? null,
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
				project.tone ||
				project.briefAnalysis?.productionHints.recommendedTone ||
				"serious",
			audioMode: isVlogFormat ? "none" : project.audioMode || "narration",
			voiceGender: project.voiceGender || "male",
			keepSourceAudioWhenAvailable: isVlogFormat
				? true
				: (project.keepSourceAudioWhenAvailable ?? false),
			subtitleEnabled: project.subtitleEnabled ?? true,
			ambienceTrackId: project.ambienceTrackId ?? null,
			customAmbienceTrackId: project.customAmbienceTrackId ?? null,
		});
	}

	async function handleProductionSettingsSubmit(
		values: ProjectProductionSettingsValues,
	) {
		const shouldRegenerateStoryboard =
			project.status === "setup_draft" || values.template !== project.template;

		setIsSubmittingProductionSettings(true);
		try {
			await apiClient.patch(
				`/projects/${project.id}/setup`,
				values as unknown as Record<string, unknown>,
			);

			if (shouldRegenerateStoryboard) {
				wizard.markStoryboardGenerationStarted();
				await apiClient.post(`/projects/${project.id}/storyboard/generate`, {});
				await wizard.refresh();
				wizard.triggerPollAfterSubmit();
				// auto-advance to step 2 happens via polling when status becomes "storyboard_ready"
			} else {
				await wizard.refresh();
				wizard.setDisplayStep(2);
			}
		} catch {
			toast.error(wizard.copy.page.toasts.decomposeError);
		} finally {
			setIsSubmittingProductionSettings(false);
		}
	}

	async function handleUploadReferenceImage(characterId: string, file: File) {
		setUploadingCharacterId(characterId);
		try {
			const formData = new FormData();
			formData.append("file", file);
			await apiClient.post(
				`/projects/${project.id}/characters/${characterId}/reference-images`,
				formData,
				true,
			);
			await wizard.refresh();
			toast.success(wizard.copy.storyboardStep.uploadSuccess);
		} catch {
			toast.error(wizard.copy.storyboardStep.uploadError);
		} finally {
			setUploadingCharacterId(null);
		}
	}

	async function handleDeleteReferenceImage(
		characterId: string,
		referenceImageId: string,
	) {
		setDeletingReferenceImageId(referenceImageId);
		try {
			await apiClient.delete(
				`/projects/${project.id}/characters/${characterId}/reference-images/${referenceImageId}`,
			);
			await wizard.refresh();
			toast.success(wizard.copy.storyboardStep.deleteSuccess);
		} catch {
			toast.error(wizard.copy.storyboardStep.deleteError);
		} finally {
			setDeletingReferenceImageId(null);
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
						visualStyle: normalizeVideoVisualStyle(
							project.briefAnalysis?.visualStyle ?? "none",
						),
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
								<Button
									onClick={() =>
										wizard.setDisplayStep(wizard.currentProjectStep)
									}
								>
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
						project.status === "setup_draft" ||
						project.status === "generating_storyboard"
							? wizard.copy.page.generatingScenes
							: wizard.copy.page.updatingStoryboardFromSettings
					}
					isLoading={
						isSubmittingProductionSettings ||
						project.status === "generating_storyboard"
					}
					prompt={project.prompt}
					tone={project.tone}
					visualStyle={project.briefAnalysis?.visualStyle ?? "none"}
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
					casting={project.casting}
					characterReferenceImages={project.characterReferenceImages}
					uploadingCharacterId={uploadingCharacterId}
					deletingReferenceImageId={deletingReferenceImageId}
					onUploadReferenceImage={handleUploadReferenceImage}
					onDeleteReferenceImage={handleDeleteReferenceImage}
					continueDisabledOverride={!wizard.isStoryboardReady}
				/>
			);
			break;
		case 3:
			body = (
				<ScenesMediaStep
					projectId={project.id}
					editableScenes={wizard.editableScenes}
					scenes={wizard.scenesToRender}
					imagePrompts={wizard.imagePrompts}
					videoPrompts={wizard.videoPrompts}
					hasNarration={wizard.hasNarration}
					subtitleEnabled={project.subtitleEnabled ?? true}
					narrationLanguage={project.language}
					audioGeneratingIds={wizard.audioGeneratingIds}
					isGeneratingAllAudio={wizard.isGeneratingAllAudio}
					isAudioGenerationBusy={wizard.isAudioGenerationBusy}
					missingNarrationCount={wizard.missingPendingNarrationCount}
					invalidNarrationCount={wizard.invalidPendingNarrationCount}
					missingAudioCount={wizard.effectiveMissingPendingAudioCount}
					optimisticImageGeneratingIndexes={
						wizard.optimisticImageGeneratingIndexes
					}
					erroredImagesCount={wizard.erroredImagesCount}
					allImageScenesErrored={wizard.allImageScenesErrored}
					allImagesReady={wizard.allImagesReady}
					missingImagesCount={wizard.missingImagesCount}
					staleImagesCount={wizard.staleImagesCount}
					isGeneratingMissingImages={wizard.isGeneratingMissingImages}
					isImageGenerationBusy={wizard.isImageGenerationBusy}
					useSingleImage={wizard.usesSingleImage}
					optimisticVideoGeneratingIndexes={
						wizard.optimisticVideoGeneratingIndexes
					}
					primaryAction={wizard.videoPrimaryAction}
					isVideosReady={wizard.isVideosStepReady}
					missingVideosCount={wizard.missingVideosCount}
					staleVideosCount={wizard.staleVideosCount}
					isGeneratingMissingVideos={wizard.isGeneratingMissingVideos}
					isVideoGenerationBusy={wizard.isVideoGenerationBusy}
					isCancellingGeneration={wizard.isCancellingGeneration}
					isReviewMode={wizard.isReviewMode}
					regeneratingCount={wizard.regeneratingCount}
					onBack={wizard.handleBack}
					onContinue={async () => {
						if (wizard.pendingScenes && wizard.hasLocalDraftChangesUpTo(1)) {
							try {
								await wizard.saveSceneDraft(wizard.pendingScenes, 1);
							} catch {
								toast.error(wizard.copy.page.toasts.saveScenesError);
								return;
							}
						}
						if (wizard.hasLocalDraftChangesUpTo(2)) {
							try {
								await wizard.saveSceneDraft(
									wizard.buildSceneDraftPayload(
										project.scenes,
										wizard.imagePrompts,
										wizard.videoPrompts,
									),
									2,
								);
							} catch {
								toast.error(wizard.copy.page.toasts.saveScenesError);
								return;
							}
						}
						await wizard.handleVideoStepContinue();
					}}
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
							wizard.saveSceneDraft(wizard.pendingScenes, 1).catch(() => {
								toast.error(wizard.copy.page.toasts.saveScenesError);
							});
						}
					}}
					onGenerateAudio={wizard.handleGenerateAudio}
					onGenerateAllAudio={wizard.handleGenerateAllAudio}
					onCancelAudioGeneration={
						!wizard.isReviewMode && wizard.hasQueuedAudioGeneration
							? wizard.handleCancelQueuedGeneration
							: undefined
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
					onCancelImageGeneration={
						!wizard.isReviewMode && wizard.isGeneratingMissingImages
							? () => {
									wizard.imageBatchCancelRequestedRef.current = true;
								}
							: !wizard.isReviewMode && wizard.hasQueuedImageGeneration
								? wizard.handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingImages={wizard.handleGenerateMissingImages}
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
					onCancelVideoGeneration={
						!wizard.isReviewMode && wizard.isGeneratingMissingVideos
							? () => {
									wizard.videoBatchCancelRequestedRef.current = true;
								}
							: !wizard.isReviewMode && wizard.hasQueuedVideoGeneration
								? wizard.handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingVideos={wizard.handleGenerateMissingVideos}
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
