"use client";

import { Search, Star, Video } from "lucide-react";
import { useState } from "react";
import { VideoItem } from "@/components/dashboard/VideoItem";
import { VideoListArchived } from "@/components/dashboard/VideoListArchived";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Typography } from "@/components/ui/Typography";
import { useVideos } from "@/context/VideosContext";

export default function VideosPage() {
	const { videos, loading, favoriteVideos } = useVideos();
	const [searchTerm, setSearchTerm] = useState("");

	const filtered = videos.filter((v) =>
		v.prompt.toLowerCase().includes(searchTerm.toLowerCase()),
	);
	const filteredFavorites = filtered.filter((video) => video.isFavorite);
	const sortedFiltered = [...filtered].sort((a, b) => {
		if (a.isFavorite === b.isFavorite) {
			return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
		}
		return a.isFavorite ? -1 : 1;
	});

	return (
		<div className="space-y-6">
			<Tabs defaultValue="all" className="space-y-6">
				<div className="flex gap-4 items-center justify-between sm:flex-row flex-col">
					<TabsList>
						<TabsTrigger value="all">Toutes</TabsTrigger>
						<TabsTrigger value="favorites">
							Favoris
							{favoriteVideos.length > 0 ? ` (${favoriteVideos.length})` : ""}
						</TabsTrigger>
						<TabsTrigger value="errors">Erreurs</TabsTrigger>
					</TabsList>
					<div className="w-full max-w-none md:max-w-80">
						<SearchInput
							placeholder="Rechercher une vidéo..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							onClear={() => setSearchTerm("")}
						/>
					</div>
				</div>

				<TabsContent value="all" className="mt-0 border-none outline-none">
					<div className="space-y-6">
						{loading ? (
							<Typography color="muted" className="p-8 text-center">
								Chargement...
							</Typography>
						) : videos.length === 0 ? (
							<EmptyState
								title="Aucune vidéo"
								description="Générez votre première vidéo depuis le dashboard."
								icon={Video}
							/>
						) : (
							<>
								<div className="px-1">
									<Typography variant="h3">
										{videos.length} vidéo{videos.length > 1 ? "s" : ""}
									</Typography>
								</div>
								{sortedFiltered.length > 0 ? (
									<div className="space-y-4">
										{sortedFiltered.map((video) => (
											<VideoItem key={video.id} project={video} showActions />
										))}
									</div>
								) : (
									<EmptyState
										title="Aucun résultat"
										description={`Aucune vidéo ne correspond à "${searchTerm}".`}
										icon={Search}
									/>
								)}
							</>
						)}
					</div>
				</TabsContent>

				<TabsContent
					value="favorites"
					className="mt-0 border-none outline-none"
				>
					{loading ? (
						<Typography color="muted" className="p-8 text-center">
							Chargement...
						</Typography>
					) : filteredFavorites.length > 0 ? (
						<div className="space-y-4">
							{filteredFavorites.map((video) => (
								<VideoItem key={video.id} project={video} showActions />
							))}
						</div>
					) : (
						<EmptyState
							title="Aucun favori"
							description={
								searchTerm
									? `Aucun favori ne correspond à "${searchTerm}".`
									: "Ajoute des vidéos en favori pour les retrouver ici."
							}
							icon={Star}
						/>
					)}
				</TabsContent>

				<TabsContent value="errors">
					<VideoListArchived />
				</TabsContent>
			</Tabs>
		</div>
	);
}
