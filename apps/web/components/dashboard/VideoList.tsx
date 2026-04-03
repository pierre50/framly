"use client";

import { ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/Sidebar";
import { useVideos } from "@/context/VideosContext";
import { Typography } from "../ui/Typography";

export function VideoList() {
	const pathname = usePathname();

	const { activeVideos, loading } = useVideos();

	const recentProjects = activeVideos.slice(0, 5);

	if (loading) {
		return (
			<div className="flex items-center justify-center py-4">
				<Loader2 className="h-4 w-4 animate-spin " />
			</div>
		);
	}

	if (activeVideos.length === 0) {
		return (
			<div className="px-4 py-2 group-data-[collapsible=icon]:hidden">
				<Typography
					italic
					color="mutedDark"
					variant="sm"
					className="whitespace-nowrap"
				>
					Aucun projet récent
				</Typography>
			</div>
		);
	}

	return (
		<SidebarMenu className="px-2">
			{recentProjects.map((project) => {
				const isActive = pathname.includes(project.id);
				return (
					<SidebarMenuItem key={project.id}>
						<SidebarMenuButton asChild isActive={isActive}>
							<Link
								href={`/videos/${project.id}`}
								className="flex items-center justify-between group-data-[collapsible=icon]:justify-center"
							>
								<div className="flex items-center gap-2 overflow-hidden group-data-[collapsible=icon]:hidden">
									<div
										className={`h-1.5 w-1.5 rounded-full shrink-0 ${isActive ? "bg-primary" : "bg-slate-300"}`}
									/>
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
			{activeVideos.length > 5 && (
				<SidebarMenuItem>
					<SidebarMenuButton asChild>
						<Link
							href="/videos"
							className="group-data-[collapsible=icon]:justify-center"
						>
							<Typography
								variant="xs"
								color="mutedDark"
								className="group-data-[collapsible=icon]:hidden"
							>
								Voir toutes les vidéos ({activeVideos.length})
							</Typography>
						</Link>
					</SidebarMenuButton>
				</SidebarMenuItem>
			)}
		</SidebarMenu>
	);
}
