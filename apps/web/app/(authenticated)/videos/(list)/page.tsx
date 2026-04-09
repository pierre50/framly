"use client";

import { Search, Star, Video } from "lucide-react";
import { useState } from "react";
import { VideoItem } from "@/components/dashboard/VideoItem";
import { VideoListArchived } from "@/components/dashboard/VideoListArchived";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";

export default function VideosPage() {
	const { videos, loading, archivedVideos } = useProjects();
	const { copy } = useLanguage();
	const [searchTerm, setSearchTerm] = useState("");

	const normalizedSearch = searchTerm.toLowerCase();
	const favoriteProjects = videos.filter((video) => video.isFavorite);
	const filtered = videos.filter((v) =>
		(v.title ?? v.prompt).toLowerCase().includes(normalizedSearch) ||
		v.prompt.toLowerCase().includes(normalizedSearch),
	);
	const activeProjects = filtered.filter((video) => !video.isArchived);
	const filteredArchived = filtered.filter((video) => video.isArchived);
	const filteredFavorites = filtered.filter((video) => video.isFavorite);
	const filteredErrors = filtered.filter(
		(video) => video.status === "error" && !video.isArchived,
	);
	const sortedFiltered = [...filtered].sort((a, b) => {
		if (a.isFavorite === b.isFavorite) {
			return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
		}
		return a.isFavorite ? -1 : 1;
	});
	const sortedActive = sortedFiltered.filter((video) => !video.isArchived);
	const sortedArchived = sortedFiltered.filter((video) => video.isArchived);
	const sortedFavorites = [...filteredFavorites].sort(
		(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	);

	return (
		<div className="space-y-6">
			<Tabs defaultValue="active" className="space-y-6">
				<div className="flex gap-4 items-center justify-between sm:flex-row flex-col">
					<TabsList>
						<TabsTrigger value="active">
							{copy.videos.list.tabs.active}
						</TabsTrigger>
						<TabsTrigger value="archived">
							{copy.videos.list.tabs.archived}
							{archivedVideos.length > 0 ? ` (${archivedVideos.length})` : ""}
						</TabsTrigger>
						<TabsTrigger value="favorites">
							{copy.videos.list.tabs.favorites}
							{favoriteProjects.length > 0
								? ` (${favoriteProjects.length})`
								: ""}
						</TabsTrigger>
						<TabsTrigger value="errors">{copy.videos.list.tabs.errors}</TabsTrigger>
					</TabsList>
					<div className="w-full max-w-none md:max-w-80">
						<SearchInput
							placeholder={copy.videos.list.searchPlaceholder}
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							onClear={() => setSearchTerm("")}
						/>
					</div>
				</div>

				<TabsContent value="active" className="mt-0 border-none outline-none">
					<div className="space-y-6">
						{loading ? (
							<Typography color="muted" className="p-8 text-center">
								{copy.videos.list.loading}
							</Typography>
						) : activeProjects.length === 0 ? (
							<EmptyState
								title={copy.videos.list.empty.title}
								description={copy.videos.list.empty.description}
								icon={Video}
							/>
						) : (
							<>
								<div className="px-1">
									<Typography variant="h3">
										{copy.videos.list.count(activeProjects.length)}
									</Typography>
								</div>
								{sortedActive.length > 0 ? (
									<div className="space-y-4">
										{sortedActive.map((video) => (
											<VideoItem key={video.id} project={video} showActions />
										))}
									</div>
								) : (
									<EmptyState
										title={copy.videos.list.noResults.title}
										description={copy.videos.list.noResults.description(
											searchTerm,
										)}
										icon={Search}
									/>
								)}
							</>
						)}
					</div>
				</TabsContent>

				<TabsContent value="archived" className="mt-0 border-none outline-none">
					{loading ? (
						<Typography color="muted" className="p-8 text-center">
							{copy.videos.list.loading}
						</Typography>
					) : sortedArchived.length > 0 ? (
						<div className="space-y-4">
							{sortedArchived.map((video) => (
								<VideoItem key={video.id} project={video} showActions />
							))}
						</div>
					) : (
						<EmptyState
							title={copy.videos.list.noArchived.title}
							description={copy.videos.list.noArchived.description}
							icon={Video}
						/>
					)}
				</TabsContent>

				<TabsContent
					value="favorites"
					className="mt-0 border-none outline-none"
				>
					{loading ? (
						<Typography color="muted" className="p-8 text-center">
							{copy.videos.list.loading}
						</Typography>
					) : sortedFavorites.length > 0 ? (
						<div className="space-y-4">
							{sortedFavorites.map((video) => (
								<VideoItem key={video.id} project={video} showActions />
							))}
						</div>
					) : (
						<EmptyState
							title={copy.videos.list.noFavorites.title}
							description={copy.videos.list.noFavorites.description(searchTerm)}
							icon={Star}
						/>
					)}
				</TabsContent>

				<TabsContent value="errors">
					<VideoListArchived videos={filteredErrors} />
				</TabsContent>
			</Tabs>
		</div>
	);
}
