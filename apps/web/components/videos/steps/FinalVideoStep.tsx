"use client";

import type { Project } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import {
	Check,
	Download,
	Loader2,
	Plus,
	RefreshCw,
	Share2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { StepErrorBox } from "./StepErrorBox";
import { ProjectStepFooter } from "./ProjectStepFooter";

function sanitizeFileNamePart(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-zA-Z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.toLowerCase();
}

function getProjectDownloadName(project: Project): string {
	const sourceName = project.title?.trim() || project.prompt.trim() || "framly-video";
	const sanitizedName = sanitizeFileNamePart(sourceName);

	return `${sanitizedName || "framly-video"}.mp4`;
}

interface FinalVideoStepProps {
	project: Project;
	isAssembling: boolean;
	isAssemblyReady: boolean;
	isRetryingAssembly: boolean;
	onBack: () => void;
	onNewVideo: () => void;
	onRegenerateVideo: () => void;
	onStartAssembly: () => void;
	onRetryAssembly: () => void;
}

export function FinalVideoStep({
	project,
	isAssembling,
	isAssemblyReady,
	isRetryingAssembly,
	onBack,
	onNewVideo,
	onRegenerateVideo,
	onStartAssembly,
	onRetryAssembly,
}: FinalVideoStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [isSharing, setIsSharing] = useState(false);
	const [isDownloading, setIsDownloading] = useState(false);
	const [shareState, setShareState] = useState<"idle" | "copied" | "error">(
		"idle",
	);
	const [shareCountdown, setShareCountdown] = useState(5);
	const hasTriggeredAutoAssemblyRef = useRef(false);
	const assemblyStatusMessages = [
		copy.finalVideoStep.assemblyStagePreparing,
		copy.finalVideoStep.assemblyStageStitching,
		copy.finalVideoStep.assemblyStageAudio,
		copy.finalVideoStep.assemblyStageSubtitles,
	];
	const [assemblyStatusIndex, setAssemblyStatusIndex] = useState(0);
	const hasReadyFinalVideo =
		Boolean(project.finalVideoUrl) &&
		project.status === "done" &&
		!project.hasDraftChanges;
	const hasOutdatedFinalVideo =
		Boolean(project.finalVideoUrl) && !hasReadyFinalVideo;
	const canStartAssembly =
		isAssemblyReady || (hasOutdatedFinalVideo && project.status !== "error");
	const finalVideoUrl = project.finalVideoUrl ?? undefined;
	const isPreparingAssembly = canStartAssembly && !isAssembling;
	const finalVideoDownloadName = getProjectDownloadName(project);

	useEffect(() => {
		if (hasReadyFinalVideo || project.status === "error") {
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
		project.status,
	]);

	useEffect(() => {
		if (shareState !== "copied") {
			setShareCountdown(5);
			return;
		}

		const interval = window.setInterval(() => {
			setShareCountdown((current) => {
				if (current <= 1) {
					window.clearInterval(interval);
					setShareState("idle");
					return 5;
				}

				return current - 1;
			});
		}, 1000);

		return () => window.clearInterval(interval);
	}, [shareState]);

	useEffect(() => {
		if (!isAssembling && !canStartAssembly) {
			setAssemblyStatusIndex(0);
			return;
		}

		const interval = window.setInterval(() => {
			setAssemblyStatusIndex(
				(current) => (current + 1) % assemblyStatusMessages.length,
			);
		}, 2200);

		return () => window.clearInterval(interval);
	}, [assemblyStatusMessages.length, canStartAssembly, isAssembling]);

	const handleShare = async () => {
		if (!project.finalVideoUrl || isSharing) {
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
					url: project.finalVideoUrl,
				});
				return;
			}

			if (
				typeof navigator !== "undefined" &&
				navigator.clipboard &&
				typeof navigator.clipboard.writeText === "function"
			) {
				await navigator.clipboard.writeText(project.finalVideoUrl);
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

	const handleDownload = async () => {
		if (
			!finalVideoUrl ||
			typeof document === "undefined" ||
			typeof window === "undefined" ||
			isDownloading
		) {
			return;
		}

		setIsDownloading(true);

		try {
			const response = await fetch(finalVideoUrl);
			if (!response.ok) {
				throw new Error(`Failed to download final video: ${response.status}`);
			}

			const blob = await response.blob();
			const objectUrl = window.URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = objectUrl;
			link.download = finalVideoDownloadName;
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.URL.revokeObjectURL(objectUrl);
		} finally {
			setIsDownloading(false);
		}
	};

	return (
		<>
			{isAssembling || canStartAssembly ? (
				<div className="flex flex-col items-center gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-8 text-center">
					<Loader2 className="h-8 w-8 animate-spin text-primary" />
					<Typography variant="h3">
						{isPreparingAssembly
							? copy.finalVideoStep.assemblyStagePreparing
							: copy.page.stepMeta.assemblyInProgress}
					</Typography>
					<Typography color="muted" variant="sm">
						{isPreparingAssembly
							? copy.page.stepMeta.assemblingScenes
							: hasOutdatedFinalVideo
							? copy.finalVideoStep.draftWarningDescription
							: copy.page.stepMeta.assemblingScenes}
					</Typography>
					<Typography
						variant="xs"
						className="rounded-full bg-background/70 px-3 py-1 text-muted-foreground"
					>
						{assemblyStatusMessages[assemblyStatusIndex]}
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
								{project.prompt}
							</Typography>
						</div>
						<div className="flex flex-col gap-2">
							<Button
								leftIcon={isDownloading ? Loader2 : Download}
								className="w-full"
								onClick={handleDownload}
								disabled={isDownloading}
							>
								{copy.finalVideoStep.download}
							</Button>
							<Button
								variant="secondary"
								leftIcon={isAssembling ? undefined : RefreshCw}
								onClick={onRegenerateVideo}
								disabled={isAssembling}
								className="w-full"
							>
								{isAssembling ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										{copy.finalVideoStep.assembling}
									</>
								) : (
									copy.finalVideoStep.regenerateVideo
								)}
							</Button>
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
								{copy.finalVideoStep.shareCopiedCountdown(shareCountdown)}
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
				<StepErrorBox
					title={copy.finalVideoStep.assemblyFailed}
					description={copy.finalVideoStep.assemblyFailedDescription}
					errorMessage={project.errorMessage}
				>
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
				</StepErrorBox>
			)}

			<ProjectStepFooter onBack={onBack} />
		</>
	);
}
