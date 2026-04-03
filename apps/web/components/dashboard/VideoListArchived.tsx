"use client";

import { AlertTriangle } from "lucide-react";
import { useVideos } from "@/context/VideosContext";
import { EmptyState } from "../ui/EmptyState";
import { Typography } from "../ui/Typography";
import { VideoItem } from "./VideoItem";

export function VideoListArchived() {
	const { videos } = useVideos();

	const errorVideos = videos.filter((v) => v.status === "error");

	if (!errorVideos.length) {
		return (
			<EmptyState
				title="Aucune erreur"
				description="Toutes vos vidéos ont été générées avec succès."
				icon={AlertTriangle}
			/>
		);
	}

	return (
		<div className="space-y-6">
			<div className="px-1">
				<Typography variant="h3">
					{errorVideos.length} vidéo{errorVideos.length > 1 ? "s" : ""} en erreur
				</Typography>
				<Typography variant="sm" color="muted">
					Ces générations ont échoué. Vous pouvez les supprimer ou relancer.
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
