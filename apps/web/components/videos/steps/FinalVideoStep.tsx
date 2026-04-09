"use client";

import type { Video } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import {
	Check,
	Download,
	Loader2,
	Plus,
	RefreshCw,
	Share2,
	XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface FinalVideoStepProps {
	video: Video;
	isAssembling: boolean;
	isAssemblyReady: boolean;
	isRetryingAssembly: boolean;
	onBack: () => void;
	onNewVideo: () => void;
	onStartAssembly: () => void;
	onRetryAssembly: () => void;
}

export function FinalVideoStep({
	video,
	isAssembling,
	isAssemblyReady,
	isRetryingAssembly,
	onBack,
	onNewVideo,
	onStartAssembly,
	onRetryAssembly,
}: FinalVideoStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [isSharing, setIsSharing] = useState(false);
	const [shareState, setShareState] = useState<"idle" | "copied" | "error">(
		"idle",
	);
	const hasTriggeredAutoAssemblyRef = useRef(false);
	const hasReadyFinalVideo =
		Boolean(video.finalVideoUrl) &&
		video.status === "done" &&
		!video.hasDraftChanges;
	const hasOutdatedFinalVideo =
		Boolean(video.finalVideoUrl) && !hasReadyFinalVideo;
	const canStartAssembly =
		isAssemblyReady || (hasOutdatedFinalVideo && video.status !== "error");
	const finalVideoUrl = video.finalVideoUrl ?? undefined;

	useEffect(() => {
		if (hasReadyFinalVideo || video.status === "error") {
			hasTriggeredAutoAssemblyRef.current = false;
			return;
		}

		if (!canStartAssembly || isAssembling || hasTriggeredAutoAssemblyRef.current) {
			return;
		}

		hasTriggeredAutoAssemblyRef.current = true;
		void onStartAssembly();
	}, [
		canStartAssembly,
		hasReadyFinalVideo,
		isAssembling,
		onStartAssembly,
		video.status,
	]);

	const handleShare = async () => {
		if (!video.finalVideoUrl || isSharing) {
			return;
		}

		setIsSharing(true);
		setShareState("idle");

		try {
			if (
				typeof navigator !== "undefined" &&
				typeof navigator.share === "function"
			) {
				await navigator.share({
					title: copy.finalVideoStep.shareTitle,
					text: copy.finalVideoStep.shareDescription,
					url: video.finalVideoUrl,
				});
				return;
			}

			if (
				typeof navigator !== "undefined" &&
				navigator.clipboard &&
				typeof navigator.clipboard.writeText === "function"
			) {
				await navigator.clipboard.writeText(video.finalVideoUrl);
				setShareState("copied");
				return;
			}

			setShareState("error");
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError") {
				return;
			}

			setShareState("error");
		} finally {
			setIsSharing(false);
		}
	};

	return (
		<>
			{isAssembling || canStartAssembly ? (
				<div className="flex flex-col items-center gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-8 text-center">
					<Loader2 className="h-8 w-8 animate-spin text-primary" />
					<Typography variant="h3">{copy.page.stepMeta.assemblyInProgress}</Typography>
					<Typography color="muted" variant="sm">
						{hasOutdatedFinalVideo
							? copy.finalVideoStep.draftWarningDescription
							: copy.page.stepMeta.assemblingScenes}
					</Typography>
				</div>
			) : hasReadyFinalVideo ? (
				<div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
					<video
						src={finalVideoUrl}
						controls
						loop
						className="h-135 w-76 object-cover rounded-2xl border shadow-sm mx-auto md:mx-0 shrink-0"
					>
						<track kind="captions" />
					</video>
					<div className="flex flex-col gap-4 md:flex-1">
						<div>
							<Typography variant="h3">
								{copy.finalVideoStep.readyTitle}
							</Typography>
							<Typography color="muted" variant="sm" className="mt-1">
								{copy.finalVideoStep.readySubtitle}
							</Typography>
						</div>
						<div className="rounded-xl border bg-muted/30 p-3">
							<Typography
								variant="sm"
								color="muted"
								className="line-clamp-4 leading-relaxed"
							>
								{video.prompt}
							</Typography>
						</div>
						<div className="flex flex-col gap-2">
							<a href={finalVideoUrl} download target="_blank" rel="noreferrer">
								<Button leftIcon={Download} className="w-full">
									{copy.finalVideoStep.download}
								</Button>
							</a>
							<Button
								variant="secondary"
								leftIcon={shareState === "copied" ? Check : Share2}
								onClick={handleShare}
								disabled={isSharing}
								className="w-full"
							>
								{isSharing
									? copy.finalVideoStep.sharing
									: copy.finalVideoStep.share}
							</Button>
							<Button
								variant="ghost"
								leftIcon={Plus}
								onClick={onNewVideo}
								className="w-full"
							>
								{copy.finalVideoStep.newVideo}
							</Button>
						</div>
						{shareState === "copied" ? (
							<Typography color="muted" variant="sm">
								{copy.finalVideoStep.shareCopied}
							</Typography>
						) : null}
						{shareState === "error" ? (
							<Typography color="muted" variant="sm">
								{copy.finalVideoStep.shareUnavailable}
							</Typography>
						) : null}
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

			<VideoStepFooter onBack={onBack} />
		</>
	);
}
