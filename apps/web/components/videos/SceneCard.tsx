"use client";

import type { SceneStatus, VideoScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { ImageIcon, Loader2, RefreshCw, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/Skeleton";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { InlineAction } from "./InlineAction";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneDownloadAction } from "./SceneDownloadAction";
import { SceneItemHeader } from "./SceneItemHeader";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";
import { getVideoToneFromSceneStatus } from "./videoStyles";

interface SceneCardProps {
	scene: VideoScene;
	index: number;
	projectId: string;
	showRegenerateImage: boolean;
	showRegenerateVideo: boolean;
	isVideoPhase: boolean;
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function SceneCard({
	scene,
	index,
	projectId,
	showRegenerateImage,
	showRegenerateVideo,
	isVideoPhase,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: SceneCardProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [isRegenerating, setIsRegenerating] = useState(false);
	const [isRegeneratingVideo, setIsRegeneratingVideo] = useState(false);

	const isActive =
		isRegenerating ||
		isRegeneratingVideo ||
		scene.status === "generating_audio" ||
		scene.status === "generating_image" ||
		scene.status === "generating_video";

	const effectiveStatus: SceneStatus = isRegeneratingVideo
		? "generating_video"
		: isRegenerating
			? "generating_image"
			: !isVideoPhase && scene.status === "pending" && scene.imageUrl
				? "done"
				: isVideoPhase && scene.status === "done" && !scene.videoUrl
					? "pending"
					: scene.status;

	async function handleRegenerateImage() {
		setIsRegenerating(true);
		onRegenerationStart();
		try {
			await apiClient.post(
				`/projects/${projectId}/scenes/${index}/regenerate-image`,
				{},
			);
			setIsRegenerating(false);
			onRegenerationEnd();
		} catch {
			toast.error(copy.sceneCard.regenerateImageError);
			setIsRegenerating(false);
			onRegenerationEnd();
		}
	}

	async function handleRegenerateVideo() {
		setIsRegeneratingVideo(true);
		onRegenerationStart();
		try {
			await apiClient.post(
				`/projects/${projectId}/scenes/${index}/regenerate-video`,
				{},
			);
			setIsRegeneratingVideo(false);
			onRegenerationEnd();
		} catch {
			toast.error(copy.sceneCard.regenerateVideoError);
			setIsRegeneratingVideo(false);
			onRegenerationEnd();
		}
	}

	return (
		<SceneCardFrame
			tone={isActive ? "active" : getVideoToneFromSceneStatus(effectiveStatus)}
			thumbnail={
				<SceneThumbnailPanel
					overlay={
						scene.videoUrl ? (
							<button
								type="button"
								onClick={() =>
									onPreview(
										scene.videoUrl as string,
										"video",
										`${copy.scenePreview.sceneLabelPrefix} ${index + 1}`,
									)
								}
								title={copy.scenePreview.viewClip}
								className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
							>
								<Video className="h-6 w-6 text-panel-foreground" />
							</button>
						) : scene.imageUrl ? (
							<button
								type="button"
								onClick={() =>
									onPreview(
										scene.imageUrl as string,
										"image",
										`${copy.scenePreview.sceneLabelPrefix} ${index + 1}`,
									)
								}
								title={copy.scenePreview.viewImage}
								className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
							>
								<ImageIcon className="h-6 w-6 text-panel-foreground" />
							</button>
						) : null
					}
				>
					{scene.imageUrl ? (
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
				/>
			}
			footer={
				<>
					{scene.errorMessage && (
						<Typography variant="xs" className="text-destructive">
							{scene.errorMessage}
						</Typography>
					)}

					{showRegenerateImage && scene.imageUrl && (
						<SceneDownloadAction
							projectId={projectId}
							sceneIndex={index}
							asset="image"
							fileName={`scene-${index + 1}-image`}
							label={copy.sceneCard.downloadImage}
						/>
					)}

					{showRegenerateImage && scene.imageUrl && (
						<InlineAction
							onClick={handleRegenerateImage}
							disabled={isRegenerating || scene.status === "generating_image"}
							icon={RefreshCw}
							spinning={isRegenerating}
						>
							{copy.sceneCard.regenerateImage}
						</InlineAction>
					)}
					{showRegenerateVideo && scene.videoUrl && (
						<SceneDownloadAction
							projectId={projectId}
							sceneIndex={index}
							asset="video"
							fileName={`scene-${index + 1}-video`}
							label={copy.sceneCard.downloadVideo}
						/>
					)}

					{showRegenerateVideo && scene.videoUrl && (
						<InlineAction
							onClick={handleRegenerateVideo}
							disabled={
								isRegeneratingVideo || scene.status === "generating_video"
							}
							icon={RefreshCw}
							spinning={isRegeneratingVideo}
						>
							{copy.sceneCard.regenerateVideo}
						</InlineAction>
					)}
				</>
			}
		>
			{scene.narration ? (
				<Typography
					variant="sm"
					color="muted"
					className="line-clamp-4 leading-relaxed"
				>
					{scene.narration}
				</Typography>
			) : (
				<div className="flex flex-col gap-1.5">
					<Skeleton className="h-3 w-full rounded" />
					<Skeleton className="h-3 w-4/5 rounded" />
				</div>
			)}
		</SceneCardFrame>
	);
}
