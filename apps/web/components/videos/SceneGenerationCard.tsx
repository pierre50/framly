"use client";

import type { SceneStatus, VideoScene } from "@framly/shared";
import { ImageIcon, Loader2, RefreshCw, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { apiClient } from "@/lib/api-client";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneItemHeader } from "./SceneItemHeader";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";
import { getVideoToneFromSceneStatus } from "./videoStyles";

interface SceneGenerationCardProps {
	scene: VideoScene;
	index: number;
	videoId: string;
	phase: "image" | "video";
	promptValue: string;
	isReadOnly?: boolean;
	disableGeneration?: boolean;
	isGeneratingOverride?: boolean;
	onPromptChange: (value: string) => void;
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function SceneGenerationCard({
	scene,
	index,
	videoId,
	phase,
	promptValue,
	isReadOnly = false,
	disableGeneration = false,
	isGeneratingOverride = false,
	onPromptChange,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: SceneGenerationCardProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);

	const isVideoPhase = phase === "video";
	const isActive =
		isSubmitting ||
		isGeneratingOverride ||
		scene.status === "generating_image" ||
		scene.status === "generating_video";

	const effectiveStatus: SceneStatus = isSubmitting || isGeneratingOverride
		? phase === "image"
			? "generating_image"
			: "generating_video"
		: !isVideoPhase && scene.status === "pending" && scene.imageUrl
			? "done"
			: isVideoPhase && scene.status === "done" && !scene.videoUrl
				? "pending"
				: scene.status;

	const canGenerateVideo = Boolean(scene.imageUrl);
	const actionLabel =
		phase === "image"
			? scene.imageUrl
				? "Regenerer l'image"
				: "Generer l'image"
			: scene.videoUrl
				? "Regenerer la video"
				: "Generer la video";
	const isActionDisabled =
		isReadOnly ||
		disableGeneration ||
		isActive ||
		(phase === "video" && !canGenerateVideo);

	async function handleRegenerate() {
		if (isActionDisabled) return;
		if (phase === "video" && !canGenerateVideo) {
			toast.error("Genere d'abord l'image de cette scene.");
			return;
		}

		setIsSubmitting(true);
		onRegenerationStart();

		try {
			if (phase === "image") {
				await apiClient.post(`/videos/${videoId}/scenes/${index}/regenerate-image`, {
					imagePrompt: promptValue,
				});
			} else {
				await apiClient.post(`/videos/${videoId}/scenes/${index}/regenerate-video`, {
					videoPrompt: promptValue,
				});
			}
		} catch {
			toast.error(
				phase === "image"
					? "Impossible de generer cette image."
					: "Impossible de generer cette video.",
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
						scene.videoUrl ? (
							<button
								type="button"
								onClick={() =>
									onPreview(scene.videoUrl as string, "video", `Scene ${index + 1}`)
								}
								title="Voir la video"
								className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
							>
								<Video className="h-6 w-6 text-panel-foreground" />
							</button>
						) : scene.imageUrl ? (
							<button
								type="button"
								onClick={() =>
									onPreview(scene.imageUrl as string, "image", `Scene ${index + 1}`)
								}
								title="Voir l'image"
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
							alt={`Scene ${index + 1}`}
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
					{scene.errorMessage ? (
						<Typography variant="xs" className="text-destructive">
							{scene.errorMessage}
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
				</div>
			}
		>
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<Typography variant="xs" className="uppercase tracking-[0.12em] text-muted-foreground">
						{phase === "image" ? "Prompt image" : "Prompt video"}
					</Typography>
					<Textarea
						value={promptValue}
						onChange={(event) => onPromptChange(event.target.value)}
						disabled={isReadOnly || disableGeneration || isActive}
						className="min-h-24 resize-none text-sm"
						placeholder={
							phase === "image"
								? "Decris l'image a generer..."
								: "Decris l'animation a generer..."
						}
					/>
				</div>

				{scene.narration ? (
					<div className="flex flex-col gap-1">
						<Typography variant="xs" className="uppercase tracking-[0.12em] text-muted-foreground">
							Narration
						</Typography>
						<Typography variant="sm" color="muted" className="line-clamp-4 leading-relaxed">
							{scene.narration}
						</Typography>
					</div>
				) : null}
			</div>
		</SceneCardFrame>
	);
}
