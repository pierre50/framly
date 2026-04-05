"use client";

import { APP_CONFIG } from "@framly/shared";
import { FolderOpen, LayoutDashboard, Loader2, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavUser } from "@/components/dashboard/NavUser";
import { NewVideoButton } from "@/components/dashboard/NewVideoButton";
import { VideoList } from "@/components/dashboard/VideoList";
import { SidebarAutoClose } from "@/components/dashboard/SidebarAutoClose";
import { Footer } from "@/components/public/Footer";
import { Brand } from "@/components/ui/Brand";
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarSeparator,
	SidebarTrigger,
} from "@/components/ui/Sidebar";
import { Typography } from "@/components/ui/Typography";
import { VideosProvider, useVideos } from "@/context/VideosContext";
import { useUser } from "@/context/UserContext";

function AppSidebar() {
	const { videos, favoriteVideos } = useVideos();

	return (
		<Sidebar collapsible="icon" className="shrink-0 border-r">
			<SidebarHeader className="relative p-4 grid items-center grid-cols-[1fr_auto] group-data-[collapsible=icon]:grid-cols-1">
				<Brand />
				<SidebarTrigger className="justify-self-end group-data-[collapsible=icon]:justify-self-center" />
			</SidebarHeader>

			<SidebarContent>
				<SidebarMenu className="px-2">
					<SidebarMenuItem>
						<SidebarMenuButton asChild tooltip="Dashboard">
							<Link href="/dashboard">
								<LayoutDashboard />
								<span>Dashboard</span>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
					{videos.length > 0 && (
						<SidebarMenuItem>
							<SidebarMenuButton asChild tooltip="Vidéos">
								<Link href="/videos">
									<FolderOpen />
									<span>Vidéos</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					)}
				</SidebarMenu>
				<SidebarGroup className="p-0">
					<NewVideoButton variant="sidebar" />
					<SidebarSeparator className="my-2" />
					{favoriteVideos.length > 0 && (
						<>
							<SidebarGroupLabel className="px-4 flex items-center gap-2">
								<Star className="h-3.5 w-3.5" />
								Favoris
							</SidebarGroupLabel>
							<VideoList variant="favorites" />
							<SidebarSeparator className="my-2" />
						</>
					)}
					<SidebarGroupLabel className="px-4">
						Vidéos récentes
					</SidebarGroupLabel>
					<VideoList />
				</SidebarGroup>
			</SidebarContent>

			{APP_CONFIG.IS_BETA && (
				<>
					<SidebarSeparator className="my-2" />
					<div className="hidden md:block px-4 text-center">
						<Link
							href="/faq#is-beta"
							className="group-data-[collapsible=icon]:hidden"
						>
							<Typography color="mutedDark" variant="xs">
								Version Bêta
							</Typography>
						</Link>
					</div>
				</>
			)}

			<NavUser />
		</Sidebar>
	);
}

export default function AuthenticatedLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const pathname = usePathname();
	const { profile, loading } = useUser();

	const isProjectPage = pathname.startsWith("/videos/");

	if (!profile && loading) {
		return (
			<div className="flex h-screen w-full flex-col items-center justify-center bg-background">
				<Loader2 className="h-10 w-10 animate-spin text-primary" />
				<Typography color="muted" variant="p" className="mt-4">
					Préparation de votre espace...
				</Typography>
			</div>
		);
	}

	return (
		<VideosProvider>
			<SidebarProvider>
				<SidebarAutoClose />
				<div className="flex min-h-screen w-full">
					<AppSidebar />
					<div className="flex min-w-0 flex-col w-full min-h-screen">
						<main className="flex-1 min-w-0 w-full px-0">{children}</main>
						{!isProjectPage && <Footer variant="dashboard" />}
					</div>
				</div>
			</SidebarProvider>
		</VideosProvider>
	);
}
