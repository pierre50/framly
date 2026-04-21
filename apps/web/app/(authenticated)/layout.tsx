"use client";

import { APP_CONFIG } from "@framly/shared";
import { Coins, FolderOpen, LayoutDashboard, Loader2, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavUser } from "@/components/dashboard/NavUser";
import { NewProjectButton } from "@/components/dashboard/NewProjectButton";
import { ProjectList } from "@/components/dashboard/ProjectList";
import { SidebarAutoClose } from "@/components/dashboard/SidebarAutoClose";
import { Footer } from "@/components/public/Footer";
import { Brand } from "@/components/ui/Brand";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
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
import { useLanguage } from "@/context/LanguageContext";
import { ProjectsProvider, useProjects } from "@/context/ProjectsContext";
import { useUser } from "@/context/UserContext";

function AppSidebar() {
	const { copy } = useLanguage();
	const { projects, favoriteProjects, archivedProjects } = useProjects();
	const { credits } = useUser();

	return (
		<Sidebar collapsible="icon" className="shrink-0 border-r">
			<SidebarHeader className="relative p-4 grid items-center grid-cols-[1fr_auto] group-data-[collapsible=icon]:grid-cols-1">
				<Brand />
				<SidebarTrigger className="justify-self-end group-data-[collapsible=icon]:justify-self-center" />
			</SidebarHeader>

			<SidebarContent>
				<SidebarMenu className="px-2">
					<SidebarMenuItem>
						<SidebarMenuButton
							asChild
							tooltip={copy.authenticatedLayout.sidebar.dashboard}
						>
							<Link href="/dashboard">
								<LayoutDashboard />
								<span>{copy.authenticatedLayout.sidebar.dashboard}</span>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
					{projects.length > 0 && (
						<SidebarMenuItem>
							<SidebarMenuButton
								asChild
								tooltip={copy.authenticatedLayout.sidebar.videos}
							>
								<Link href="/projects">
									<FolderOpen />
									<span>{copy.authenticatedLayout.sidebar.videos}</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					)}
					<SidebarMenuItem>
						<SidebarMenuButton
							asChild
							tooltip={`${copy.authenticatedLayout.sidebar.credits}: ${credits}`}
						>
							<Link href="/settings/pricing">
								<Coins />
								<span>{copy.authenticatedLayout.sidebar.credits}</span>
								<span className="ml-auto inline-flex min-w-8 items-center justify-center rounded-full bg-primary/12 px-2 py-0.5 text-xs font-semibold text-primary group-data-[collapsible=icon]:hidden">
									{credits}
								</span>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
				<SidebarGroup className="p-0">
					<NewProjectButton variant="sidebar" />
					<SidebarSeparator className="my-2" />
					{favoriteProjects.length > 0 && (
						<>
							<SidebarGroupLabel className="px-4 flex items-center gap-2">
								<Star className="h-3.5 w-3.5" />
								{copy.authenticatedLayout.sidebar.favorites}
							</SidebarGroupLabel>
							<ProjectList variant="favorites" />
							<SidebarSeparator className="my-2" />
						</>
					)}
					<SidebarGroupLabel className="px-4">
						{copy.authenticatedLayout.sidebar.recentVideos}
						{archivedProjects.length > 0 ? ` (${projects.length - archivedProjects.length})` : ""}
					</SidebarGroupLabel>
					<ProjectList />
					<SidebarSeparator className="my-2" />
					<div className="px-4 py-2 group-data-[collapsible=icon]:px-2">
						<div className="group-data-[collapsible=icon]:hidden">
							<LanguageToggle className="w-full justify-start" />
						</div>
						<div className="hidden group-data-[collapsible=icon]:flex justify-center">
							<LanguageToggle compact />
						</div>
					</div>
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
								{copy.authenticatedLayout.sidebar.beta}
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
	const { copy } = useLanguage();
	const pathname = usePathname();
	const { profile, loading } = useUser();

	const isProjectPage = pathname.startsWith("/projects/");

	if (!profile && loading) {
		return (
			<div className="flex h-screen w-full flex-col items-center justify-center bg-background">
				<Loader2
					className="h-10 w-10 animate-spin text-primary"
					suppressHydrationWarning
				/>
				<Typography color="muted" variant="p" className="mt-4">
					{copy.authenticatedLayout.preparingSpace}
				</Typography>
			</div>
		);
	}

	return (
		<ProjectsProvider>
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
		</ProjectsProvider>
	);
}
