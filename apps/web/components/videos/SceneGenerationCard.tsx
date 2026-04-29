"use client";

import type { SceneStatus, VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import {
	Copy,
	Download,
	ImageIcon,
	Loader2,
	MoreHorizontal,
	RefreshCw,
	Upload,
	Video,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { downloadProjectAsset } from "@/lib/download";
import { SceneCardFrame } from "./SceneCardFrame";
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
	sceneCount: number;
	projectId: string;
	phase: "image" | "video";
	promptValue: string;
	previousScene?: VideoScene | null;
	isReadOnly?: boolean;
	disableGeneration?: boolean;
	isGeneratingOverride?: boolean;
	onPromptChange: (value: string) => void;
	onPromptBlur?: () => void;
	onMoveScene?: (index: number, direction: "up" | "down") => void;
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

export function SceneGenerationCard({
	scene,
	index,
	sceneCount,
	projectId,
	phase,
	promptValue,
	previousScene = null,
	isReadOnly = false,
	disableGeneration = false,
	isGeneratingOverride = false,
	onPromptChange,
	onPromptBlur,
	onMoveScene,
	onRegenerationStart,
	onRegenerationEnd,
	onAssetUploaded,
	onPreview,
}: SceneGenerationCardProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isUploading, setIsUploading] = useState(false);

	const isVideoPhase = phase === "video";
	const effectiveStatus: SceneStatus = getAssetSceneStatus(
		scene,
		phase,
		isSubmitting || isUploading || isGeneratingOverride,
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
		isUploading ||
		isActive ||
		(phase === "video" && !canGenerateVideo);
	const isUploadDisabled =
		isReadOnly ||
		disableGeneration ||
		isSubmitting ||
		isActive ||
		(phase === "video" && !canGenerateVideo);
	const currentAssetUrl = phase === "image" ? scene.imageUrl : scene.videoUrl;
	const currentAssetDownloadName =
		phase === "image" ? `scene-${index + 1}-image` : `scene-${index + 1}-video`;
	const shouldShowPreviousVideoLastFrameAction =
		phase === "image" && index > 0;
	const canUsePreviousVideoLastFrame =
		shouldShowPreviousVideoLastFrameAction && Boolean(previousScene?.videoUrl);
	const shouldShowSceneError =
		Boolean(scene.errorMessage) &&
		(phase === "video" || !scene.imageUrl || scene.imageStale);

	async function handleRegenerate() {
		if (isActionDisabled) return;

		setIsSubmitting(true);
		let queuedGeneration = false;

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
			queuedGeneration = true;
		} catch {
			toast.error(
				phase === "image"
					? copy.sceneGenerationCard.imageGenerateError
					: copy.sceneGenerationCard.videoGenerateError,
			);
		} finally {
			setIsSubmitting(false);
			if (!queuedGeneration) {
				onRegenerationEnd();
			}
		}
	}

	async function handleUpload(files: FileList) {
		const file = files.item(0);
		if (!file || isUploadDisabled) return;

		setIsUploading(true);

		try {
			const formData = new FormData();
			formData.append("file", file);
			await apiClient.post(
				phase === "image"
					? `/projects/${projectId}/scenes/${index}/upload-image`
					: `/projects/${projectId}/scenes/${index}/upload-video`,
				formData,
				true,
			);
			await onAssetUploaded?.();
		} catch {
			toast.error(
				phase === "image"
					? copy.sceneGenerationCard.uploadImageError
					: copy.sceneGenerationCard.uploadVideoError,
			);
		} finally {
			setIsUploading(false);
		}
	}

	function handlePickUpload() {
		if (isUploadDisabled) return;
		fileInputRef.current?.click();
	}

	function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
		if (event.target.files?.length) {
			void handleUpload(event.target.files);
		}
		event.target.value = "";
	}

	async function handleDownload() {
		if (!currentAssetUrl) return;

		try {
			await downloadProjectAsset(
				`/projects/${projectId}/scenes/${index}/download?asset=${phase}`,
				currentAssetDownloadName,
			);
		} catch {
			toast.error(copy.sceneCard.downloadError);
		}
	}

	async function handleCopyPrompt() {
		try {
			if (
				typeof navigator === "undefined" ||
				!navigator.clipboard ||
				typeof navigator.clipboard.writeText !== "function"
			) {
				throw new Error("clipboard_unavailable");
			}

			await navigator.clipboard.writeText(promptValue);
			toast.success(copy.sceneGenerationCard.copyPromptSuccess);
		} catch {
			toast.error(copy.sceneGenerationCard.copyPromptError);
		}
	}

	async function handleUsePreviousVideoLastFrame() {
		if (!canUsePreviousVideoLastFrame || isUploadDisabled) return;

		setIsUploading(true);

		try {
			await apiClient.post(
				`/projects/${projectId}/scenes/${index}/download-last-frame`,
				{},
			);
			await onAssetUploaded?.();
		} catch {
			toast.error(copy.sceneGenerationCard.downloadLastFrameError);
		} finally {
			setIsUploading(false);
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
			header={
				<SceneItemHeader
					index={index}
					status={effectiveStatus}
					duration={scene.duration}
					canMoveUp={index > 0}
					canMoveDown={index < sceneCount - 1}
					moveDisabled={isReadOnly || disableGeneration || isSubmitting || isUploading}
					onMoveUp={
						onMoveScene ? () => onMoveScene(index, "up") : undefined
					}
					onMoveDown={
						onMoveScene ? () => onMoveScene(index, "down") : undefined
					}
				/>
			}
			footer={
				<div className="flex flex-col gap-2">
					<input
						ref={fileInputRef}
						type="file"
						accept={
							phase === "image"
								? "image/jpeg,image/png,image/webp"
								: "video/mp4,video/quicktime,video/webm"
						}
						className="hidden"
						onChange={handleFileInputChange}
						disabled={isUploadDisabled}
					/>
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

					{shouldShowSceneError ? (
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

					<div className="flex items-center gap-2">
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
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<button
									type="button"
									aria-label={copy.sceneGenerationCard.moreActions}
									className="inline-flex h-8 w-8 items-center justify-center rounded-(--radius) border-2 border-border bg-transparent text-foreground transition-colors hover:border-primary hover:bg-brand-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
									disabled={isSubmitting || isUploading}
								>
									{isUploading ? (
										<Loader2 className="animate-spin" />
									) : (
										<MoreHorizontal />
									)}
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start">
								<DropdownMenuItem
									disabled={isUploadDisabled}
									onSelect={(event) => {
										event.preventDefault();
										handlePickUpload();
									}}
								>
									<Upload />
									{phase === "image"
										? copy.sceneGenerationCard.uploadImage
										: copy.sceneGenerationCard.uploadVideo}
								</DropdownMenuItem>
								<DropdownMenuItem
									disabled={!currentAssetUrl}
									onSelect={(event) => {
										event.preventDefault();
										void handleDownload();
									}}
								>
									<Download />
									{phase === "image"
										? copy.sceneGenerationCard.downloadImage
										: copy.sceneGenerationCard.downloadVideo}
								</DropdownMenuItem>
								{shouldShowPreviousVideoLastFrameAction ? (
									<DropdownMenuItem
										disabled={isUploadDisabled || !canUsePreviousVideoLastFrame}
										onSelect={(event) => {
											event.preventDefault();
											void handleUsePreviousVideoLastFrame();
										}}
									>
										<Download />
										{copy.sceneGenerationCard.downloadLastFrame}
									</DropdownMenuItem>
								) : null}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>
			}
		>
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<div className="flex items-center justify-between gap-2">
						<Typography
							variant="xs"
							className="uppercase tracking-[0.12em] text-muted-foreground"
						>
							{phase === "image"
								? copy.sceneGenerationCard.imagePromptLabel
								: copy.sceneGenerationCard.videoPromptLabel}
						</Typography>
						<Button
							type="button"
							size="smallicon"
							variant="ghost"
							onClick={handleCopyPrompt}
							disabled={promptValue.trim().length === 0}
							title={copy.sceneGenerationCard.copyPrompt}
							aria-label={copy.sceneGenerationCard.copyPrompt}
						>
							<Copy />
						</Button>
					</div>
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
