"use client";

import { LogOut, Mail, MoreHorizontal, Settings } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import {
	SidebarFooter,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/Sidebar";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { Typography } from "../ui/Typography";

export function NavUser() {
	const { copy } = useLanguage();
	const { profile, logout } = useUser();
	const initial = profile?.firstName?.charAt(0) || "U";

	return (
		<SidebarFooter>
			<SidebarMenu>
				<SidebarMenuItem>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<SidebarMenuButton className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center h-12 cursor-pointer">
								<Avatar className="h-8 w-8 rounded-(--radius)">
									<AvatarImage
										src={profile?.avatarUrl}
										alt={profile?.firstName}
										referrerPolicy="no-referrer"
									/>
									<AvatarFallback className="rounded-(--radius) bg-primary/10 text-primary font-bold">
										{initial}
									</AvatarFallback>
								</Avatar>

								<div className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
									<Typography
										variant="p"
										bold
										className="truncate"
										color="white"
									>
										{profile?.firstName || copy.dashboard.navUser.defaultUser}
									</Typography>
									<Typography
										variant="sm"
										color="mutedDark"
										className="truncate"
									>
										{profile?.email}
									</Typography>
								</div>
								<MoreHorizontal className="ml-auto h-4 w-4 text-muted-dark group-data-[collapsible=icon]:hidden" />
							</SidebarMenuButton>
						</DropdownMenuTrigger>

						<DropdownMenuContent
							className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-(--radius)"
							side="top"
							align="end"
							sideOffset={4}
						>
							<DropdownMenuGroup>
								<Link href="/settings" className="w-full">
									<DropdownMenuItem>
										<Settings className="h-4 w-4" />
										<Typography variant="p">
											{copy.dashboard.navUser.settings}
										</Typography>
									</DropdownMenuItem>
								</Link>
								<Link href="/support" className="w-full">
									<DropdownMenuItem>
										<Mail className="h-4 w-4" />
										<Typography variant="p">
											{copy.dashboard.navUser.contactUs}
										</Typography>
									</DropdownMenuItem>
								</Link>
							</DropdownMenuGroup>

							<DropdownMenuSeparator />

							<DropdownMenuItem
								onClick={logout}
								className="cursor-pointer gap-2 focus:bg-destructive/10"
							>
								<LogOut className="h-4 w-4 text-destructive" />
								<Typography variant="p" color="error">
									{copy.dashboard.navUser.logout}
								</Typography>
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</SidebarMenuItem>
			</SidebarMenu>
		</SidebarFooter>
	);
}
