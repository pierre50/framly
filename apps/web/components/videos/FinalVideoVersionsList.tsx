"use client";

import type { Project } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Check, Download, Share2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import { useLanguage } from "@/context/LanguageContext";

function sanitizeFileNamePart(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-zA-Z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.toLowerCase();
}

function getProjectDownloadName(
	project: Project,
	language?: "fr" | "en",
): string {
	const sourceName =
		project.title?.trim() || project.prompt.trim() || "framly-video";
	const sanitizedName = sanitizeFileNamePart(sourceName);
	const languageSuffix = language ? `-${language}` : "";

	return `${sanitizedName || "framly-video"}${languageSuffix}.mp4`;
}

function FinalVideoVersionRow({
	project,
	version,
	isLatest,
	language,
	onPreview,
}: {
	project: Project;
	version: Project["finalVideoVersions"][number];
	isLatest: boolean;
	language: "fr" | "en";
	onPreview: (preview: { url: string; type: "video"; label: string }) => void;
}) {
	const copy = getVideoUiCopy(language);
	const [isSharing, setIsSharing] = useState(false);
	const [shareState, setShareState] = useState<"idle" | "copied" | "error">(
		"idle",
	);

	const handleShare = async () => {
		if (isSharing) {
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
					url: version.videoUrl,
				});
				return;
			}

			if (
				typeof navigator !== "undefined" &&
				navigator.clipboard &&
				typeof navigator.clipboard.writeText === "function"
			) {
				await navigator.clipboard.writeText(version.videoUrl);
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
		if (typeof document === "undefined" || typeof window === "undefined") {
			return;
		}

		const response = await fetch(version.videoUrl);
		if (!response.ok) {
			throw new Error(`Failed to download final video: ${response.status}`);
		}

		const blob = await response.blob();
		const objectUrl = window.URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = objectUrl;
		link.download = getProjectDownloadName(project, version.language);
		document.body.appendChild(link);
		link.click();
		link.remove();
		window.URL.revokeObjectURL(objectUrl);
	};

	return (
		<div className="rounded-2xl border bg-background/80 p-4 shadow-sm">
			<div className="flex flex-col gap-4">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<Typography variant="sm" bold>
								{copy.finalVideoStep.versionLabel(version.versionNumber)}
							</Typography>
							<Badge
								variant="primaryGlass"
								shape="pill"
								size="xs"
								className={isLatest ? undefined : "invisible"}
								aria-hidden={!isLatest}
							>
								{copy.finalVideoStep.latestVersion}
							</Badge>
							<Badge variant="secondary" shape="pill" size="xs">
								{version.language === "fr"
									? copy.videoSetup.languageOptions.fr
									: copy.videoSetup.languageOptions.en}
							</Badge>
						</div>
						<Typography variant="xs" color="muted" className="mt-2 block">
							{new Date(version.createdAt).toLocaleString(
								language === "fr" ? "fr-FR" : "en-US",
							)}
						</Typography>
					</div>

					<div className="flex flex-wrap gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={() =>
								onPreview({
									url: version.videoUrl,
									type: "video",
									label: copy.finalVideoStep.versionLabel(
										version.versionNumber,
									),
								})
							}
						>
							{copy.assemblyStep.openVideo}
						</Button>
						<Button
							variant="outline"
							size="sm"
							leftIcon={Download}
							onClick={() => {
								void handleDownload();
							}}
						>
							{copy.finalVideoStep.download}
						</Button>
						<Button
							variant="secondary"
							size="sm"
							leftIcon={shareState === "copied" ? Check : Share2}
							onClick={handleShare}
							disabled={isSharing}
						>
							{isSharing
								? copy.finalVideoStep.sharing
								: copy.finalVideoStep.share}
						</Button>
					</div>
				</div>

				{shareState === "copied" ? (
					<Typography color="muted" variant="xs">
						{copy.finalVideoStep.shareCopied}
					</Typography>
				) : null}
				{shareState === "error" ? (
					<Typography color="muted" variant="xs">
						{copy.finalVideoStep.shareUnavailable}
					</Typography>
				) : null}
			</div>
		</div>
	);
}

export function FinalVideoVersionsList({
	project,
	showTitle = true,
}: {
	project: Project;
	showTitle?: boolean;
}) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [preview, setPreview] = useState<{
		url: string;
		type: "video";
		label: string;
	} | null>(null);

	if (project.finalVideoVersions.length === 0) {
		return null;
	}

	return (
		<>
			<div className="rounded-2xl border bg-muted/20 p-4">
				{showTitle ? (
					<Typography variant="sm" bold>
						{copy.finalVideoStep.versionsTitle}
					</Typography>
				) : null}
				<div
					className={
						showTitle ? "mt-4 flex flex-col gap-3" : "flex flex-col gap-3"
					}
				>
					{project.finalVideoVersions.map((version, index) => (
						<FinalVideoVersionRow
							key={version.id}
							project={project}
							version={version}
							isLatest={index === 0}
							language={language}
							onPreview={setPreview}
						/>
					))}
				</div>
			</div>
			<MediaPreviewModal preview={preview} onClose={() => setPreview(null)} />
		</>
	);
}
