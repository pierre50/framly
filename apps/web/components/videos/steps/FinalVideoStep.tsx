"use client";

import type { Video, VideoScene } from "@framly/shared";
import { Download, Loader2, Plus, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneCard } from "@/components/videos/SceneCard";
import { VideoStepFooter } from "./VideoStepFooter";

interface FinalVideoStepProps {
	video: Video;
	videoId: string;
	isRetryingAssembly: boolean;
	onBack: () => void;
	onNewVideo: () => void;
	onRetryAssembly: () => void;
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}

export function FinalVideoStep({
	video,
	videoId,
	isRetryingAssembly,
	onBack,
	onNewVideo,
	onRetryAssembly,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: FinalVideoStepProps) {
	return (
		<>
			{video.finalVideoUrl ? (
				<div className="flex flex-col gap-3">
					<video
						src={video.finalVideoUrl}
						controls
						autoPlay
						loop
						className="w-full rounded-2xl border shadow-sm"
					>
						<track kind="captions" />
					</video>
					<div className="flex gap-2">
						<Button
							variant="outline"
							leftIcon={Plus}
							onClick={onNewVideo}
							className="flex-1"
						>
							Nouvelle video
						</Button>
						<a
							href={video.finalVideoUrl}
							download
							target="_blank"
							rel="noreferrer"
						>
							<Button leftIcon={Download}>Telecharger</Button>
						</a>
					</div>
				</div>
			) : (
				<div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
					<XCircle className="h-8 w-8 text-destructive" />
					<Typography variant="h3">Assemblage echoue</Typography>
					<Typography color="muted" variant="sm">
						Les scenes sont generees mais la video finale n'a pas pu etre
						assemblee.
					</Typography>
					<div className="flex gap-2">
						<Button variant="outline" leftIcon={Plus} onClick={onNewVideo}>
							Nouvelle video
						</Button>
						<Button
							leftIcon={isRetryingAssembly ? undefined : RefreshCw}
							onClick={onRetryAssembly}
							disabled={isRetryingAssembly}
						>
							{isRetryingAssembly ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Assemblage...
								</>
							) : (
								"Reessayer l'assemblage"
							)}
						</Button>
					</div>
				</div>
			)}

			<details className="group">
				<summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
					<span className="inline-block transition-transform group-open:rotate-90">
						›
					</span>
					Voir les {video.scenes.length} scenes
				</summary>
				<div className="mt-3 flex flex-col gap-3">
					{video.scenes.map((scene: VideoScene, index) => (
						<SceneCard
							key={scene.id}
							scene={scene}
							index={index}
							videoId={videoId}
							showRegenerateImage={false}
							showRegenerateVideo={false}
							isVideoPhase={false}
							onRegenerationStart={onRegenerationStart}
							onRegenerationEnd={onRegenerationEnd}
							onPreview={onPreview}
						/>
					))}
				</div>
			</details>

			<VideoStepFooter
				isFirstStep={false}
				onBack={onBack}
				actions={
					<Button variant="outline" onClick={onNewVideo}>
						Nouvelle video
					</Button>
				}
			/>
		</>
	);
}
