"use client";

import { BookText, Clock3, ScrollText, WandSparkles } from "lucide-react";
import { Settings2 } from "lucide-react";
import { usePathname } from "next/navigation";
import type React from "react";
import { use, useEffect, useState } from "react";
import { ProjectFavoriteButton } from "@/components/videos/ProjectFavoriteButton";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { NavHeader } from "@/components/ui/NavHeader";

export default function ProjectLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const { projects } = useProjects();
	const pathname = usePathname();
	const [title, setTitle] = useState<string | null>(null);
	const [isFavorite, setIsFavorite] = useState(false);
	const currentProject = projects.find((project) => project.id === id) ?? null;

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

		window.addEventListener("project-updated", handleProjectUpdated);
		return () => {
			window.removeEventListener(
				"project-updated",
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
						href: `/projects/${id}`,
						icon: WandSparkles,
						active: pathname === `/projects/${id}`,
					},
					{
						name: copy.videos.detail.tabs.brief,
						href: `/projects/${id}/brief`,
						icon: BookText,
						active: pathname === `/projects/${id}/brief`,
					},
					{
						name: copy.videos.detail.tabs.history,
						href: `/projects/${id}/history`,
						icon: Clock3,
						active: pathname === `/projects/${id}/history`,
					},
					{
						name: copy.videos.detail.tabs.ai,
						href: `/projects/${id}/journal`,
						icon: ScrollText,
						active:
							pathname === `/projects/${id}/journal` ||
							pathname === `/projects/${id}/ai`,
					},
					{
						name: copy.videos.detail.tabs.settings,
						href: `/projects/${id}/settings`,
						icon: Settings2,
						active: pathname === `/projects/${id}/settings`,
					},
				]}
				actions={
					<ProjectFavoriteButton
						projectId={id}
						isFavorite={isFavorite}
						onChange={setIsFavorite}
					/>
				}
			/>
			<main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8">{children}</main>
		</div>
	);
}
