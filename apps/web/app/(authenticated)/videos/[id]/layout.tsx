"use client";

import { BrainCircuit, Clock3, WandSparkles } from "lucide-react";
import { Settings2 } from "lucide-react";
import { usePathname } from "next/navigation";
import type React from "react";
import { use, useEffect, useState } from "react";
import { VideoFavoriteButton } from "@/components/videos/VideoFavoriteButton";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { NavHeader } from "@/components/ui/NavHeader";

export default function VideoLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const { videos } = useProjects();
	const pathname = usePathname();
	const [title, setTitle] = useState<string | null>(null);
	const [isFavorite, setIsFavorite] = useState(false);
	const currentProject = videos.find((video) => video.id === id) ?? null;

	useEffect(() => {
		if (!currentProject) return;
		setTitle(currentProject.title ?? null);
		setIsFavorite(Boolean(currentProject.isFavorite));
	}, [currentProject]);

	useEffect(() => {
		function handleProjectUpdated(event: Event) {
			const customEvent = event as CustomEvent<{ id: string; title?: string }>;
			if (customEvent.detail?.id !== id) return;
			if (customEvent.detail.title) {
				setTitle(customEvent.detail.title);
			}
		}

		window.addEventListener("video-project-updated", handleProjectUpdated);
		return () => {
			window.removeEventListener(
				"video-project-updated",
				handleProjectUpdated,
			);
		};
	}, [id]);

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={title ?? copy.videos.detail.generatingTitle}
				subtitle={`${copy.videos.detail.idPrefix} ${id.slice(0, 8)}`}
				tabs={[
					{
						name: copy.videos.detail.tabs.create,
						href: `/videos/${id}`,
						icon: WandSparkles,
						active: pathname === `/videos/${id}`,
					},
					{
						name: copy.videos.detail.tabs.history,
						href: `/videos/${id}/history`,
						icon: Clock3,
						active: pathname === `/videos/${id}/history`,
					},
					{
						name: copy.videos.detail.tabs.ai,
						href: `/videos/${id}/ai`,
						icon: BrainCircuit,
						active: pathname === `/videos/${id}/ai`,
					},
					{
						name: copy.videos.detail.tabs.settings,
						href: `/videos/${id}/settings`,
						icon: Settings2,
						active: pathname === `/videos/${id}/settings`,
					},
				]}
				actions={
					<VideoFavoriteButton
						videoId={id}
						isFavorite={isFavorite}
						onChange={setIsFavorite}
					/>
				}
			/>
			<main className="flex-1 max-w-5xl w-full mx-auto p-6">{children}</main>
		</div>
	);
}
