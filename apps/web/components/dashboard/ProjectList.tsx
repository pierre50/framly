"use client";

import { ChevronRight, Loader2, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/Sidebar";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { Typography } from "../ui/Typography";

interface ProjectListProps {
	variant?: "recent" | "favorites";
}

export function ProjectList({ variant = "recent" }: ProjectListProps) {
	const pathname = usePathname();
	const { copy } = useLanguage();

	const { projects, favoriteProjects, loading } = useProjects();
	const activeProjects = projects.filter((project) => !project.isArchived);

	const items =
		variant === "favorites"
			? favoriteProjects.slice(0, 5)
			: activeProjects.slice(0, 5);

	if (loading) {
		return (
			<div className="flex items-center justify-center py-4">
				<Loader2 className="h-4 w-4 animate-spin " />
			</div>
		);
	}

	if (items.length === 0) {
		return (
			<div className="px-4 py-2 group-data-[collapsible=icon]:hidden">
				<Typography
					italic
					color="mutedDark"
					variant="sm"
					className="whitespace-nowrap"
				>
					{variant === "favorites"
						? copy.dashboard.videoList.noFavoriteVideos
						: copy.dashboard.videoList.noRecentProjects}
				</Typography>
			</div>
		);
	}

	return (
		<SidebarMenu className="px-2">
			{items.map((project) => {
				const isActive = pathname.includes(project.id);
				return (
					<SidebarMenuItem key={project.id}>
						<SidebarMenuButton asChild isActive={isActive}>
							<Link
								href={`/projects/${project.id}`}
								className="flex items-center justify-between group-data-[collapsible=icon]:justify-center"
							>
								<div className="flex items-center gap-2 overflow-hidden group-data-[collapsible=icon]:hidden">
									{variant === "favorites" ? (
										<Star className="h-3.5 w-3.5 shrink-0 fill-current text-primary" />
									) : (
										<div
											className={`h-1.5 w-1.5 rounded-full shrink-0 ${isActive ? "bg-primary" : "bg-slate-300"}`}
										/>
									)}
									<Typography truncate color="white">
										{project.prompt}
									</Typography>
								</div>
								<ChevronRight
									className={`h-3 w-3 shrink-0 transition-transform ${isActive ? "rotate-90 opacity-100" : "opacity-50"}`}
								/>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
				);
			})}
			{variant === "recent" && activeProjects.length > 5 && (
				<SidebarMenuItem>
					<SidebarMenuButton asChild>
						<Link
							href="/projects"
							className="group-data-[collapsible=icon]:justify-center"
						>
							<Typography
								variant="xs"
								color="mutedDark"
								className="group-data-[collapsible=icon]:hidden"
							>
								{copy.dashboard.videoList.allVideos} ({activeProjects.length})
							</Typography>
						</Link>
					</SidebarMenuButton>
				</SidebarMenuItem>
			)}
		</SidebarMenu>
	);
}
