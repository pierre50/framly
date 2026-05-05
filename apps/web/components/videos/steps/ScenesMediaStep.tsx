"use client";

import type { DecomposedScene, ProjectLanguage, VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { ProjectPhaseNotice } from "@/components/videos/ProjectPhaseNotice";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { SceneGenerationCard } from "@/components/videos/SceneGenerationCard";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";

interface ScenesMediaStepProps {
	projectId: string;
	editableScenes: DecomposedScene[];
	scenes: VideoScene[];
	imagePrompts: string[];
	videoPrompts: string[];
	hasNarration: boolean;
	subtitleEnabled: boolean;
	narrationLanguage: ProjectLanguage;
	audioGeneratingIds: Set<string>;
	isGeneratingAllAudio: boolean;
	isAudioGenerationBusy: boolean;
	missingNarrationCount: number;
	invalidNarrationCount: number;
	missingAudioCount: number;
	optimisticImageGeneratingIndexes: Set<number>;
	erroredImagesCount: number;
	allImageScenesErrored: boolean;
	allImagesReady: boolean;
	missingImagesCount: number;
	staleImagesCount: number;
	isGeneratingMissingImages: boolean;
	isImageGenerationBusy: boolean;
	useSingleImage?: boolean;
	optimisticVideoGeneratingIndexes: Set<number>;
	primaryAction: "generate" | "regenerate" | "continue";
	isVideosReady: boolean;
	missingVideosCount: number;
	staleVideosCount: number;
	isGeneratingMissingVideos: boolean;
	isVideoGenerationBusy: boolean;
	isCancellingGeneration: boolean;
	isReviewMode: boolean;
	regeneratingCount: number;
	onBack: () => void;
	onContinue: () => void;
	onResumeCurrentStep: () => void;
	onChangeScene: (index: number, scene: DecomposedScene) => void;
	onMoveScene: (index: number, direction: "up" | "down") => void;
	onBlurScene?: () => void;
	onGenerateAudio: (index: number) => void;
	onGenerateAllAudio: () => void;
	onCancelAudioGeneration?: () => void;
	onImagePromptChange: (index: number, value: string) => void;
	onImagePromptBlur?: () => void;
	onCancelImageGeneration?: () => void;
	onGenerateMissingImages: () => void;
	onVideoPromptChange: (index: number, value: string) => void;
	onVideoPromptBlur?: () => void;
	onCancelVideoGeneration?: () => void;
	onGenerateMissingVideos: () => void;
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

export function ScenesMediaStep({
	projectId,
	editableScenes,
	scenes,
	imagePrompts,
	videoPrompts,
	hasNarration,
	subtitleEnabled,
	narrationLanguage,
	audioGeneratingIds,
	isGeneratingAllAudio,
	isAudioGenerationBusy,
	missingNarrationCount,
	invalidNarrationCount,
	missingAudioCount,
	optimisticImageGeneratingIndexes,
	erroredImagesCount,
	allImageScenesErrored,
	allImagesReady,
	missingImagesCount,
	staleImagesCount,
	isGeneratingMissingImages,
	isImageGenerationBusy,
	useSingleImage = false,
	optimisticVideoGeneratingIndexes,
	primaryAction,
	isVideosReady,
	missingVideosCount,
	staleVideosCount,
	isGeneratingMissingVideos,
	isVideoGenerationBusy,
	isCancellingGeneration,
	isReviewMode,
	regeneratingCount,
	onBack,
	onContinue,
	onResumeCurrentStep,
	onChangeScene,
	onMoveScene,
	onBlurScene,
	onGenerateAudio,
	onGenerateAllAudio,
	onCancelAudioGeneration,
	onImagePromptChange,
	onImagePromptBlur,
	onCancelImageGeneration,
	onGenerateMissingImages,
	onVideoPromptChange,
	onVideoPromptBlur,
	onCancelVideoGeneration,
	onGenerateMissingVideos,
	onRegenerationStart,
	onRegenerationEnd,
	onAssetUploaded,
	onPreview,
}: ScenesMediaStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	const visibleScenes = useSingleImage ? scenes.slice(0, 1) : scenes;
	const visibleEditableScenes = useSingleImage
		? editableScenes.slice(0, 1)
		: editableScenes;

	const activeImageCount = visibleScenes.filter(
		(scene, index) =>
			optimisticImageGeneratingIndexes.has(index) ||
			scene.status === "generating_image",
	).length;
	const displayedActiveImageCount = Math.max(activeImageCount, regeneratingCount);
	const readyImageCount = useSingleImage
		? visibleScenes[0]?.imageUrl && !visibleScenes[0].imageStale
			? 1
			: 0
		: scenes.filter((scene) => Boolean(scene.imageUrl) && !scene.imageStale).length;
	const totalImageCount = useSingleImage ? 1 : scenes.length;
	const pendingImageGenerationCount = useSingleImage
		? visibleScenes[0] &&
			(!visibleScenes[0].imageUrl || visibleScenes[0].imageStale)
			? 1
			: 0
		: missingImagesCount + staleImagesCount;

	const activeVideoCount = scenes.filter(
		(scene, index) =>
			optimisticVideoGeneratingIndexes.has(index) ||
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

	const footerCancelAction = !isReviewMode
		? onCancelVideoGeneration
			? (
				<Button
					variant="destructiveGlass"
					onClick={onCancelVideoGeneration}
					loading={isCancellingGeneration}
				>
					{copy.videosStep.cancel}
				</Button>
			)
			: onCancelImageGeneration
				? (
					<Button
						variant="destructiveGlass"
						onClick={onCancelImageGeneration}
						loading={isCancellingGeneration}
					>
						{copy.imagesStep.cancel}
					</Button>
				)
				: onCancelAudioGeneration
					? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelAudioGeneration}
							loading={isCancellingGeneration}
						>
							{copy.voicesStep.cancel}
						</Button>
					)
					: null
		: null;

	return (
		<>
			<div className="flex flex-col gap-4">
				{visibleEditableScenes.map((editableScene, index) => {
					const scene = visibleScenes[index];
					if (!scene) return null;
					return (
						<div key={editableScene.id} className="flex flex-col gap-2">
							<SceneEditor
								scene={editableScene}
								index={index}
								sceneCount={visibleEditableScenes.length}
								projectId={projectId}
								isGeneratingAudio={audioGeneratingIds.has(editableScene.id)}
								disableAudioGeneration={isAudioGenerationBusy}
								showAudioControls={hasNarration}
								emptyStateLabel={
									hasNarration
										? copy.sceneEditor.scriptValidation
										: copy.sceneEditor.sceneReview
								}
								textPlaceholder={
									hasNarration
										? copy.sceneEditor.narrationPlaceholder
										: copy.sceneEditor.sceneDescriptionPlaceholder
								}
								helperText={
									hasNarration ? undefined : copy.sceneEditor.noVoiceHelper
								}
								narrationLanguage={narrationLanguage}
								onChange={(updated) => onChangeScene(index, updated)}
								onBlur={onBlurScene}
								onMoveScene={onMoveScene}
								onGenerateAudio={() => onGenerateAudio(index)}
							/>
							<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
								<SceneGenerationCard
									scene={scene}
									index={index}
									sceneCount={visibleScenes.length}
									projectId={projectId}
									phase="image"
									promptValue={imagePrompts[index] ?? scene.imagePrompt}
									previousScene={visibleScenes[index - 1] ?? null}
									isReadOnly={false}
									disableGeneration={
										isCancellingGeneration ||
										optimisticImageGeneratingIndexes.has(index) ||
										scene.status === "generating_image"
									}
									isGeneratingOverride={optimisticImageGeneratingIndexes.has(
										index,
									)}
									onPromptChange={(value) => onImagePromptChange(index, value)}
									onPromptBlur={onImagePromptBlur}
									onMoveScene={onMoveScene}
									onRegenerationStart={onRegenerationStart}
									onRegenerationEnd={onRegenerationEnd}
									onAssetUploaded={onAssetUploaded}
									onPreview={onPreview}
								/>
								<SceneGenerationCard
									scene={scene}
									index={index}
									sceneCount={visibleScenes.length}
									projectId={projectId}
									phase="video"
									promptValue={videoPrompts[index] ?? scene.videoPrompt}
									isReadOnly={false}
									disableGeneration={
										isCancellingGeneration ||
										optimisticVideoGeneratingIndexes.has(index) ||
										scene.status === "generating_video"
									}
									isGeneratingOverride={optimisticVideoGeneratingIndexes.has(
										index,
									)}
									onPromptChange={(value) => onVideoPromptChange(index, value)}
									onPromptBlur={onVideoPromptBlur}
									onMoveScene={onMoveScene}
									onRegenerationStart={onRegenerationStart}
									onRegenerationEnd={onRegenerationEnd}
									onAssetUploaded={onAssetUploaded}
									onPreview={onPreview}
								/>
							</div>
						</div>
					);
				})}
			</div>

			{/* Narration notices */}
			{hasNarration && invalidNarrationCount > 0 ? (
				<ProjectPhaseNotice tone="danger">
					<Typography variant="sm" color="muted">
						{copy.voicesStep.narrationTooLongNotice(invalidNarrationCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : !hasNarration ? (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{missingNarrationCount > 0
							? copy.voicesStep.noNarrationPendingNotice(missingNarrationCount)
							: subtitleEnabled
								? copy.voicesStep.noNarrationWithSubtitlesNotice
								: copy.voicesStep.noNarrationNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : missingAudioCount > 0 ? (
				<ProjectPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateAllAudio}
							disabled={isAudioGenerationBusy || invalidNarrationCount > 0}
							loading={isGeneratingAllAudio}
						>
							{copy.voicesStep.generateMissing(missingAudioCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.voicesStep.waitingNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.voicesStep.readyNotice}
					</Typography>
				</ProjectPhaseNotice>
			)}

			{/* Image notices */}
			{isImageGenerationBusy ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.progress(
							readyImageCount,
							totalImageCount,
							displayedActiveImageCount,
						)}
					</Typography>
				</ProjectPhaseNotice>
			) : pendingImageGenerationCount > 0 && !isReviewMode ? (
				<ProjectPhaseNotice
					action={
						<Button
							variant="outline"
							onClick={onGenerateMissingImages}
							loading={isGeneratingMissingImages}
							disabled={isCancellingGeneration}
						>
							{copy.imagesStep.generatePending(pendingImageGenerationCount)}
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.notice}
					</Typography>
				</ProjectPhaseNotice>
			) : staleImagesCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.imagesStep.staleNotice(staleImagesCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : allImagesReady && !allImageScenesErrored ? (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.imagesStep.readyNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			{erroredImagesCount > 0 ? (
				<ProjectPhaseNotice tone="danger">
					<Typography variant="sm" className="text-destructive">
						{copy.imagesStep.errorNotice(erroredImagesCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : null}

			{/* Video notices */}
			{isVideoGenerationBusy || regeneratingCount > 0 ? (
				<ProjectPhaseNotice>
					<Typography variant="sm" color="muted">
						{copy.videosStep.progress(
							readyVideoCount,
							scenes.length,
							displayedActiveVideoCount,
						)}
					</Typography>
				</ProjectPhaseNotice>
			) : pendingVideoGenerationCount > 0 && !isReviewMode ? (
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
			) : isVideosReady ? (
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
					) : (
						footerCancelAction
					)
				}
				continueLabel={isReviewMode ? undefined : primaryActionLabel}
				continueDisabled={
					isReviewMode
						? undefined
						: !isVideosReady || regeneratingCount > 0 || isVideoGenerationBusy
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
