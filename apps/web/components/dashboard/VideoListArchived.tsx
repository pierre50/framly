"use client";

import { AlertTriangle } from "lucide-react";
import type { VideoListItem } from "@framly/shared";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState } from "../ui/EmptyState";
import { Typography } from "../ui/Typography";
import { VideoItem } from "./VideoItem";

export function VideoListArchived({
	videos,
}: {
	videos?: VideoListItem[];
}) {
	const { copy, language } = useLanguage();
	const errorVideos = (videos ?? []).filter((v) => v.status === "error");
	const errorCountLabel =
		language === "en"
			? `${errorVideos.length} video${errorVideos.length > 1 ? "s" : ""} ${copy.dashboard.videoListArchived.errorCountSuffix}`
			: `${errorVideos.length} video${errorVideos.length > 1 ? "s" : ""} ${copy.dashboard.videoListArchived.errorCountSuffix}`;

	if (!errorVideos.length) {
		return (
			<EmptyState
				title={copy.dashboard.videoListArchived.noErrorTitle}
				description={copy.dashboard.videoListArchived.noErrorDescription}
				icon={AlertTriangle}
			/>
		);
	}

	return (
		<div className="space-y-6">
			<div className="px-1">
				<Typography variant="h3">{errorCountLabel}</Typography>
				<Typography variant="sm" color="muted">
					{copy.dashboard.videoListArchived.errorDescription}
				</Typography>
			</div>
			<div className="space-y-4">
				{errorVideos.map((video) => (
					<VideoItem key={video.id} project={video} showActions />
				))}
			</div>
		</div>
	);
}
