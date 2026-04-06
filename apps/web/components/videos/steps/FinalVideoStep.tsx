"use client";

import type { Video } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Download, Loader2, Plus, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface FinalVideoStepProps {
	video: Video;
	isRetryingAssembly: boolean;
	onBack: () => void;
	onNewVideo: () => void;
	onRetryAssembly: () => void;
}

export function FinalVideoStep({
	video,
	isRetryingAssembly,
	onBack,
	onNewVideo,
	onRetryAssembly,
}: FinalVideoStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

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
							{copy.finalVideoStep.newVideo}
						</Button>
						<a
							href={video.finalVideoUrl}
							download
							target="_blank"
							rel="noreferrer"
						>
							<Button leftIcon={Download}>
								{copy.finalVideoStep.download}
							</Button>
						</a>
					</div>
				</div>
			) : (
				<div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
					<XCircle className="h-8 w-8 text-destructive" />
					<Typography variant="h3">
						{copy.finalVideoStep.assemblyFailed}
					</Typography>
					<Typography color="muted" variant="sm">
						{copy.finalVideoStep.assemblyFailedDescription}
					</Typography>
					{video.errorMessage ? (
						<div className="w-full rounded-xl border border-destructive/20 bg-background/70 p-3 text-left">
							<Typography
								variant="sm"
								className="break-words font-mono text-destructive"
							>
								{video.errorMessage}
							</Typography>
						</div>
					) : null}
					<div className="flex gap-2">
						<Button variant="outline" leftIcon={Plus} onClick={onNewVideo}>
							{copy.finalVideoStep.newVideo}
						</Button>
						<Button
							leftIcon={isRetryingAssembly ? undefined : RefreshCw}
							onClick={onRetryAssembly}
							disabled={isRetryingAssembly}
						>
							{isRetryingAssembly ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									{copy.finalVideoStep.assembling}
								</>
							) : (
								copy.finalVideoStep.retryAssembly
							)}
						</Button>
					</div>
				</div>
			)}

			<VideoStepFooter isFirstStep={false} onBack={onBack} />
		</>
	);
}
