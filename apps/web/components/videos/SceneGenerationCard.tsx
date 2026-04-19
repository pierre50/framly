"use client";

import type { SceneStatus, VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { ImageIcon, Loader2, RefreshCw, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneDownloadAction } from "./SceneDownloadAction";
import { SceneItemHeader } from "./SceneItemHeader";
import { SceneStaleTag } from "./SceneStaleTag";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";
import {
	getAssetSceneStatus,
	getVideoToneFromSceneStatus,
} from "./videoStyles";

interface SceneGenerationCardProps {
	scene: VideoScene;
	index: number;
	projectId: string;
	phase: "image" | "video";
	promptValue: string;
	isReadOnly?: boolean;
	disableGeneration?: boolean;
	isGeneratingOverride?: boolean;
	onPromptChange: (value: string) => void;
	onPromptBlur?: () => void;
	onRegenerationStart: (index: number) => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function SceneGenerationCard({
	scene,
	index,
	projectId,
	phase,
	promptValue,
	isReadOnly = false,
	disableGeneration = false,
	isGeneratingOverride = false,
	onPromptChange,
	onPromptBlur,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: SceneGenerationCardProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const isVideoPhase = phase === "video";
	const effectiveStatus: SceneStatus = getAssetSceneStatus(
		scene,
		phase,
		isSubmitting || isGeneratingOverride,
	);
	const isActive =
		effectiveStatus === "generating_image" ||
		effectiveStatus === "generating_video";
	const previewTarget =
		phase === "video"
			? scene.videoUrl
				? {
						url: scene.videoUrl,
						type: "video" as const,
						title: copy.scenePreview.viewVideo,
						icon: Video,
					}
				: scene.imageUrl
					? {
							url: scene.imageUrl,
							type: "image" as const,
							title: copy.scenePreview.viewImage,
							icon: ImageIcon,
						}
					: null
			: scene.imageUrl
				? {
						url: scene.imageUrl,
						type: "image" as const,
						title: copy.scenePreview.viewImage,
						icon: ImageIcon,
					}
				: null;

	const canGenerateVideo = Boolean(scene.imageUrl) && !scene.imageStale;
	const showMissingTag =
		phase === "image"
			? !scene.imageUrl && !isActive
			: !scene.videoUrl && !isActive;
	const showImageChangedTag =
		phase === "image" && Boolean(scene.imageUrl) && Boolean(scene.imageStale);
	const showSourceChangedTag =
		phase === "video" && Boolean(scene.videoUrl) && Boolean(scene.videoStale);
	const actionLabel =
		phase === "image"
			? scene.imageUrl
				? copy.sceneGenerationCard.regenerateImage
				: copy.sceneGenerationCard.generateImage
			: scene.videoUrl
				? copy.sceneGenerationCard.regenerateVideo
				: copy.sceneGenerationCard.generateVideo;
	const isActionDisabled =
		isReadOnly ||
		disableGeneration ||
		isActive ||
		(phase === "video" && !canGenerateVideo);

	async function handleRegenerate() {
		if (isActionDisabled) return;

		setIsSubmitting(true);

		try {
			if (phase === "image") {
				await apiClient.post(
					`/projects/${projectId}/scenes/${index}/regenerate-image`,
					{
						imagePrompt: promptValue,
					},
				);
			} else {
				await apiClient.post(
					`/projects/${projectId}/scenes/${index}/regenerate-video`,
					{
						videoPrompt: promptValue,
					},
				);
			}
			onRegenerationStart(index);
		} catch {
			toast.error(
				phase === "image"
					? copy.sceneGenerationCard.imageGenerateError
					: copy.sceneGenerationCard.videoGenerateError,
			);
		} finally {
			setIsSubmitting(false);
			onRegenerationEnd();
		}
	}

	return (
		<SceneCardFrame
			tone={isActive ? "active" : getVideoToneFromSceneStatus(effectiveStatus)}
			thumbnail={
				<SceneThumbnailPanel
					overlay={
						previewTarget ? (
							<button
								type="button"
								onClick={() =>
									onPreview(
										previewTarget.url,
										previewTarget.type,
										`${copy.scenePreview.sceneLabelPrefix} ${index + 1}`,
										index,
									)
								}
								title={previewTarget.title}
								className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
							>
								<previewTarget.icon className="h-6 w-6 text-panel-foreground" />
							</button>
						) : null
					}
				>
					{isVideoPhase && scene.videoUrl ? (
						// biome-ignore lint/a11y/useMediaCaption: card thumbnail preview only
						<video
							src={scene.videoUrl}
							className="h-full w-full object-cover"
							muted
							loop
							playsInline
						/>
					) : scene.imageUrl ? (
						// biome-ignore lint/performance/noImgElement: no Next image needed here
						<img
							src={scene.imageUrl}
							alt={`${copy.scenePreview.sceneLabelPrefix} ${index + 1}`}
							className="h-full w-full object-cover"
						/>
					) : (
						<div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
							{isActive ? (
								<Loader2 className="h-5 w-5 animate-spin" />
							) : phase === "video" ? (
								<Video className="h-5 w-5 opacity-40" />
							) : (
								<ImageIcon className="h-5 w-5 opacity-40" />
							)}
						</div>
					)}
				</SceneThumbnailPanel>
			}
			header={<SceneItemHeader index={index} status={effectiveStatus} />}
			footer={
				<div className="flex flex-col gap-2">
					{showMissingTag ? (
						<SceneStaleTag
							tone="missing"
							label={
								phase === "image"
									? copy.sceneGenerationCard.imageMissing
									: copy.sceneGenerationCard.videoMissing
							}
						/>
					) : null}
					{showImageChangedTag ? (
						<SceneStaleTag
							tone="stale"
							label={copy.sceneGenerationCard.imageNeedsRefresh}
						/>
					) : null}
					{showSourceChangedTag ? (
						<SceneStaleTag
							tone="stale"
							label={copy.sceneGenerationCard.videoNeedsRefresh}
						/>
					) : null}

					{scene.errorMessage ? (
						<Typography variant="xs" className="text-destructive">
							{scene.errorMessage}
						</Typography>
					) : phase === "video" && !scene.imageUrl ? (
						<Typography variant="xs" color="muted">
							{copy.sceneGenerationCard.generateImageFirstError}
						</Typography>
					) : phase === "video" && scene.imageStale ? (
						<Typography variant="xs" color="muted">
							{copy.sceneGenerationCard.generateImageFirstError}
						</Typography>
					) : null}

					<Button
						variant="outline"
						size="sm"
						leftIcon={isSubmitting ? undefined : RefreshCw}
						loading={isSubmitting}
						disabled={isActionDisabled}
						onClick={handleRegenerate}
						className="w-fit"
					>
						{actionLabel}
					</Button>
					{phase === "image" && scene.imageUrl ? (
						<SceneDownloadAction
							href={scene.imageUrl}
							fileName={`scene-${index + 1}-image`}
							label={copy.sceneGenerationCard.downloadImage}
						/>
					) : null}
					{phase === "video" && scene.videoUrl ? (
						<SceneDownloadAction
							href={scene.videoUrl}
							fileName={`scene-${index + 1}-video`}
							label={copy.sceneGenerationCard.downloadVideo}
						/>
					) : null}
				</div>
			}
		>
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<Typography
						variant="xs"
						className="uppercase tracking-[0.12em] text-muted-foreground"
					>
						{phase === "image"
							? copy.sceneGenerationCard.imagePromptLabel
							: copy.sceneGenerationCard.videoPromptLabel}
					</Typography>
					<Textarea
						value={promptValue}
						onChange={(event) => onPromptChange(event.target.value)}
						onBlur={onPromptBlur}
						disabled={isReadOnly || disableGeneration || isActive}
						className="min-h-24 resize-none text-sm"
						placeholder={
							phase === "image"
								? copy.sceneGenerationCard.imagePromptPlaceholder
								: copy.sceneGenerationCard.videoPromptPlaceholder
						}
					/>
				</div>

				{scene.narration ? (
					<div className="flex flex-col gap-1">
						<Typography
							variant="xs"
							className="uppercase tracking-[0.12em] text-muted-foreground"
						>
							{copy.sceneGenerationCard.narrationLabel}
						</Typography>
						<Typography
							variant="sm"
							color="muted"
							className="line-clamp-4 leading-relaxed"
						>
							{scene.narration}
						</Typography>
					</div>
				) : null}
			</div>
		</SceneCardFrame>
	);
}
