"use client";

import type { Project } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import {
	Check,
	Copy,
	Download,
	Loader2,
	Plus,
	RefreshCw,
	Share2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { downloadProjectAsset } from "@/lib/download";
import { ProjectStepFooter } from "./ProjectStepFooter";
import { StepErrorBox } from "./StepErrorBox";

function sanitizeFileNamePart(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-zA-Z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.toLowerCase();
}

function getProjectDownloadName(project: Project, language?: "fr" | "en"): string {
	const sourceName = project.title?.trim() || project.prompt.trim() || "framly-video";
	const sanitizedName = sanitizeFileNamePart(sourceName);
	const languageSuffix = language ? `-${language}` : "";

	return `${sanitizedName || "framly-video"}${languageSuffix}.mp4`;
}

function getLanguageFlag(language: "fr" | "en"): string {
	return language === "fr" ? "🇫🇷" : "🇺🇸";
}

function normalizeHashtagSeed(value: string): string | null {
	const normalized = value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-zA-Z0-9_]+/g, "")
		.toLowerCase();
	return normalized.length >= 3 ? `#${normalized}` : null;
}

function getProjectHashtags(project: Project): string[] {
	if (project.socialHashtags?.length > 0) {
		return project.socialHashtags;
	}

	const baseText = `${project.title ?? ""} ${project.prompt}`.trim();
	const words = baseText
		.split(/\s+/)
		.map((word) => normalizeHashtagSeed(word))
		.filter((word): word is string => Boolean(word))
		.filter((word, index, array) => array.indexOf(word) === index)
		.slice(0, 6);

	return [...words, "#shorts", "#reels", "#tiktok"].slice(0, 10);
}

function getReadyFinalVideos(project: Project): {
	language: "fr" | "en";
	url: string;
	versionNumber: number | null;
	createdAt: string | null;
}[] {
	const latestByLanguage = new Map<
		"fr" | "en",
		{
			language: "fr" | "en";
			url: string;
			versionNumber: number | null;
			createdAt: string | null;
		}
	>();

	for (const version of project.finalVideoVersions) {
		if (latestByLanguage.has(version.language)) continue;
		latestByLanguage.set(version.language, {
			language: version.language,
			url: version.videoUrl,
			versionNumber: version.versionNumber,
			createdAt: version.createdAt,
		});
	}

	if (latestByLanguage.size === 0 && project.finalVideoUrl) {
		latestByLanguage.set(project.language, {
			language: project.language,
			url: project.finalVideoUrl,
			versionNumber: null,
			createdAt: null,
		});
	}

	const order = project.outputLanguages?.length
		? project.outputLanguages
		: [project.language];

	return [
		...order.flatMap((language) => {
			const video = latestByLanguage.get(language);
			return video ? [video] : [];
		}),
		...[...latestByLanguage.values()].filter(
			(video) => !order.includes(video.language),
		),
	];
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
	const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
	const [shareState, setShareState] = useState<"idle" | "copied" | "error">(
		"idle",
	);
	const [hashtagCopyState, setHashtagCopyState] = useState<
		"idle" | "copied" | "error"
	>("idle");
	const [youtubeDescriptionCopyState, setYoutubeDescriptionCopyState] =
		useState<"idle" | "copied" | "error">("idle");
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
	const isPreparingAssembly = canStartAssembly && !isAssembling;
	const readyFinalVideos = getReadyFinalVideos(project);
	const hashtags = getProjectHashtags(project);
	const hashtagText = hashtags.join(" ");
	const youtubeDescription = project.youtubeDescription?.trim() ?? "";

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

	const handleDownload = async (videoLanguage: "fr" | "en") => {
		if (
			typeof document === "undefined" ||
			typeof window === "undefined" ||
			downloadingUrl
		) {
			return;
		}

		setDownloadingUrl(videoLanguage);

		try {
			await downloadProjectAsset(
				`/projects/${project.id}/final-video/download?language=${videoLanguage}`,
				getProjectDownloadName(project, videoLanguage),
			);
		} catch {
			toast.error(copy.sceneCard.downloadError);
		} finally {
			setDownloadingUrl(null);
		}
	};

	const handleCopyHashtags = async () => {
		try {
			if (
				typeof navigator === "undefined" ||
				!navigator.clipboard ||
				typeof navigator.clipboard.writeText !== "function"
			) {
				throw new Error("clipboard_unavailable");
			}

			await navigator.clipboard.writeText(hashtagText);
			setHashtagCopyState("copied");
			window.setTimeout(() => setHashtagCopyState("idle"), 2200);
		} catch {
			setHashtagCopyState("error");
		}
	};

	const handleCopyYoutubeDescription = async () => {
		try {
			if (
				typeof navigator === "undefined" ||
				!navigator.clipboard ||
				typeof navigator.clipboard.writeText !== "function" ||
				!youtubeDescription
			) {
				throw new Error("clipboard_unavailable");
			}

			await navigator.clipboard.writeText(youtubeDescription);
			setYoutubeDescriptionCopyState("copied");
			window.setTimeout(
				() => setYoutubeDescriptionCopyState("idle"),
				2200,
			);
		} catch {
			setYoutubeDescriptionCopyState("error");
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
				<div className="flex flex-col gap-5">
					<div className="grid gap-4 md:grid-cols-2">
						{readyFinalVideos.map((video) => {
							const isDownloading = downloadingUrl === video.language;
							return (
								<div
									key={`${video.language}-${video.url}`}
									className="flex flex-col gap-3 rounded-2xl border bg-background/80 p-3 shadow-sm"
								>
									<div className="flex items-center justify-between gap-3 px-1">
										<div className="flex items-center gap-2">
											<span className="text-lg" aria-hidden>
												{getLanguageFlag(video.language)}
											</span>
											<Typography variant="sm" bold>
												{video.language === "fr"
													? copy.videoSetup.languageOptions.fr
													: copy.videoSetup.languageOptions.en}
											</Typography>
										</div>
										{video.versionNumber ? (
											<Typography variant="xs" color="muted">
												{copy.finalVideoStep.versionLabel(
													video.versionNumber,
												)}
											</Typography>
										) : null}
									</div>
									<video
										src={video.url}
										controls
										loop
										className="mx-auto h-135 w-76 max-w-full shrink-0 rounded-xl border object-cover shadow-sm"
									>
										<track kind="captions" />
									</video>
									<Button
										leftIcon={isDownloading ? Loader2 : Download}
										className="w-full"
										onClick={() => handleDownload(video.language)}
										disabled={Boolean(downloadingUrl)}
									>
										{copy.finalVideoStep.download}
									</Button>
								</div>
							);
						})}
					</div>

					<div className="flex flex-col gap-4 rounded-2xl border bg-muted/20 p-4">
						<div>
							<Typography variant="h3">
								{copy.finalVideoStep.readyTitle}
							</Typography>
							<Typography
								color="muted"
								variant="sm"
								className="mt-1 block"
							>
								{copy.finalVideoStep.readySubtitle}
							</Typography>
						</div>
						{youtubeDescription ? (
							<div className="rounded-xl border bg-background/70 p-3">
								<div className="flex items-center justify-between gap-3">
									<div>
										<Typography variant="sm" bold>
											{copy.finalVideoStep.youtubeDescriptionTitle}
										</Typography>
										<Typography
											variant="xs"
											color="muted"
											className="mt-1 block"
										>
											{copy.finalVideoStep.youtubeDescriptionSubtitle}
										</Typography>
									</div>
									<Button
										type="button"
										size="smallicon"
										variant="ghost"
										onClick={handleCopyYoutubeDescription}
										title={copy.finalVideoStep.copyYoutubeDescription}
										aria-label={copy.finalVideoStep.copyYoutubeDescription}
									>
										{youtubeDescriptionCopyState === "copied" ? (
											<Check />
										) : (
											<Copy />
										)}
									</Button>
								</div>
								<div className="mt-3 rounded-lg bg-muted/50 p-3">
									<Typography variant="sm" className="whitespace-pre-wrap">
										{youtubeDescription}
									</Typography>
								</div>
								{youtubeDescriptionCopyState === "copied" ? (
									<Typography
										color="muted"
										variant="xs"
										className="mt-2 block"
									>
										{copy.finalVideoStep.youtubeDescriptionCopied}
									</Typography>
								) : null}
								{youtubeDescriptionCopyState === "error" ? (
									<Typography
										color="muted"
										variant="xs"
										className="mt-2 block"
									>
										{copy.finalVideoStep.youtubeDescriptionCopyError}
									</Typography>
								) : null}
							</div>
						) : null}
						<div className="rounded-xl border bg-background/70 p-3">
							<div className="flex items-center justify-between gap-3">
								<div>
									<Typography variant="sm" bold>
										{copy.finalVideoStep.hashtagsTitle}
									</Typography>
									<Typography
										variant="xs"
										color="muted"
										className="mt-1 block"
									>
										{copy.finalVideoStep.hashtagsSubtitle}
									</Typography>
								</div>
								<Button
									type="button"
									size="smallicon"
									variant="ghost"
									onClick={handleCopyHashtags}
									title={copy.finalVideoStep.copyHashtags}
									aria-label={copy.finalVideoStep.copyHashtags}
								>
									{hashtagCopyState === "copied" ? <Check /> : <Copy />}
								</Button>
							</div>
							<div className="mt-3 rounded-lg bg-muted/50 p-3">
								<Typography variant="sm" className="break-words">
									{hashtagText}
								</Typography>
							</div>
							{hashtagCopyState === "copied" ? (
								<Typography
									color="muted"
									variant="xs"
									className="mt-2 block"
								>
									{copy.finalVideoStep.hashtagsCopied}
								</Typography>
							) : null}
							{hashtagCopyState === "error" ? (
								<Typography
									color="muted"
									variant="xs"
									className="mt-2 block"
								>
									{copy.finalVideoStep.hashtagsCopyError}
								</Typography>
							) : null}
						</div>
						<div className="grid gap-2 sm:grid-cols-3">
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
