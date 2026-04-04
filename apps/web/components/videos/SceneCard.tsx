"use client";

import type { SceneStatus, VideoScene } from "@framly/shared";
import { ImageIcon, Loader2, RefreshCw, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/Skeleton";
import { Typography } from "@/components/ui/Typography";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneStatusBadge } from "./SceneStatusBadge";

interface SceneCardProps {
	scene: VideoScene;
	index: number;
	videoId: string;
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
	videoId,
	showRegenerateImage,
	showRegenerateVideo,
	isVideoPhase,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: SceneCardProps) {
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
				`/videos/${videoId}/scenes/${index}/regenerate-image`,
				{},
			);
			setIsRegenerating(false);
			onRegenerationEnd();
		} catch {
			toast.error("Impossible de regénérer l'image.");
			setIsRegenerating(false);
			onRegenerationEnd();
		}
	}

	async function handleRegenerateVideo() {
		setIsRegeneratingVideo(true);
		onRegenerationStart();
		try {
			await apiClient.post(
				`/videos/${videoId}/scenes/${index}/regenerate-video`,
				{},
			);
			setIsRegeneratingVideo(false);
			onRegenerationEnd();
		} catch {
			toast.error("Impossible de regénérer la vidéo.");
			setIsRegeneratingVideo(false);
			onRegenerationEnd();
		}
	}

	return (
		<SceneCardFrame
			tone={
				isActive
					? "active"
					: effectiveStatus === "done"
						? "done"
						: effectiveStatus === "error"
							? "error"
							: effectiveStatus === "pending"
								? "muted"
								: "default"
			}
			thumbnail={
				<div className="relative h-32 w-18 overflow-hidden rounded-lg border border-border/60 bg-muted">
					{scene.imageUrl ? (
						// biome-ignore lint/performance/noImgElement: no Next image needed here
						<img
							src={scene.imageUrl}
							alt={`Scène ${index + 1}`}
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

					{scene.videoUrl ? (
						<button
							type="button"
							onClick={() =>
								onPreview(
									scene.videoUrl as string,
									"video",
									`Scène ${index + 1}`,
								)
							}
							title="Voir le clip"
							className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
						>
							<Video className="h-6 w-6 text-white" />
						</button>
					) : scene.imageUrl ? (
						<button
							type="button"
							onClick={() =>
								onPreview(
									scene.imageUrl as string,
									"image",
									`Scène ${index + 1}`,
								)
							}
							title="Voir l'image"
							className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
						>
							<ImageIcon className="h-6 w-6 text-white" />
						</button>
					) : null}
				</div>
			}
			header={
				<>
					<Typography variant="sm" className="font-semibold text-foreground/80">
						Scène {index + 1}
					</Typography>
					<SceneStatusBadge status={effectiveStatus} />
				</>
			}
			footer={
				<>
					{scene.errorMessage && (
						<Typography variant="xs" className="text-destructive">
							{scene.errorMessage}
						</Typography>
					)}

					{showRegenerateImage && scene.imageUrl && (
						<button
							type="button"
							onClick={handleRegenerateImage}
							disabled={isRegenerating || scene.status === "generating_image"}
							className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 w-fit"
						>
							<RefreshCw
								className={cn("h-3 w-3", isRegenerating && "animate-spin")}
							/>
							Regénérer l'image
						</button>
					)}
					{showRegenerateVideo && scene.videoUrl && (
						<button
							type="button"
							onClick={handleRegenerateVideo}
							disabled={
								isRegeneratingVideo || scene.status === "generating_video"
							}
							className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 w-fit"
						>
							<RefreshCw
								className={cn("h-3 w-3", isRegeneratingVideo && "animate-spin")}
							/>
							Regénérer la vidéo
						</button>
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
