"use client";

import { Search, Star, Video } from "lucide-react";
import { useState } from "react";
import { ProjectItem } from "@/components/dashboard/ProjectItem";
import { ProjectListArchived } from "@/components/dashboard/ProjectListArchived";
import { EmptyState } from "@/components/ui/EmptyState";
import { NavHeader } from "@/components/ui/NavHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";

export default function ProjectsPage() {
	const { projects, loading, archivedProjects } = useProjects();
	const { copy } = useLanguage();
	const [searchTerm, setSearchTerm] = useState("");

	const normalizedSearch = searchTerm.toLowerCase();
	const favoriteProjects = projects.filter((project) => project.isFavorite);
	const filtered = projects.filter((v) =>
		(v.title ?? v.prompt).toLowerCase().includes(normalizedSearch) ||
		v.prompt.toLowerCase().includes(normalizedSearch),
	);
	const activeProjects = filtered.filter((project) => !project.isArchived);
	const filteredFavorites = filtered.filter((project) => project.isFavorite);
	const filteredErrors = filtered.filter(
		(project) => project.status === "error" && !project.isArchived,
	);
	const sortedFiltered = [...filtered].sort((a, b) => {
		if (a.isFavorite === b.isFavorite) {
			return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
		}
		return a.isFavorite ? -1 : 1;
	});
	const sortedActive = sortedFiltered.filter((project) => !project.isArchived);
	const sortedArchived = sortedFiltered.filter((project) => project.isArchived);
	const sortedFavorites = [...filteredFavorites].sort(
		(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
	);

	return (
		<div className="flex min-h-screen flex-col bg-background">
			<NavHeader
				title={copy.videos.list.title}
				subtitle={copy.videos.list.subtitle}
			/>

			<main className="flex-1 mx-auto w-full max-w-5xl animate-in fade-in p-6 duration-300">
				<Tabs defaultValue="active" className="space-y-6">
					<div className="flex gap-4 items-center justify-between sm:flex-row flex-col">
						<TabsList>
							<TabsTrigger value="active">
								{copy.videos.list.tabs.active}
							</TabsTrigger>
							<TabsTrigger value="archived">
								{copy.videos.list.tabs.archived}
								{archivedProjects.length > 0
									? ` (${archivedProjects.length})`
									: ""}
							</TabsTrigger>
							<TabsTrigger value="favorites">
								{copy.videos.list.tabs.favorites}
								{favoriteProjects.length > 0
									? ` (${favoriteProjects.length})`
									: ""}
							</TabsTrigger>
							<TabsTrigger value="errors">
								{copy.videos.list.tabs.errors}
							</TabsTrigger>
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
											{sortedActive.map((project) => (
												<ProjectItem
													key={project.id}
													project={project}
													showActions
												/>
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
								{sortedArchived.map((project) => (
									<ProjectItem key={project.id} project={project} showActions />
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
								{sortedFavorites.map((project) => (
									<ProjectItem key={project.id} project={project} showActions />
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
						<ProjectListArchived projects={filteredErrors} />
					</TabsContent>
				</Tabs>
			</main>
		</div>
	);
}
