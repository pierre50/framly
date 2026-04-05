"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { cn } from "@/lib/utils";
import { SidebarTrigger } from "./Sidebar";
import { Typography } from "./Typography";

interface Tab {
	name: string;
	href: string;
	icon: LucideIcon;
	active: boolean;
}

interface NavHeaderProps {
	title?: React.ReactNode;
	subtitle?: string;
	loading?: boolean;
	actions?: React.ReactNode;
	tabs?: Tab[];
	className?: string;
}

export function NavHeader({
	title,
	subtitle,
	loading = false,
	actions,
	tabs,
	className,
}: NavHeaderProps) {
	return (
		<header
			className={cn(
				"sticky top-0 z-30 w-full border-b border-border bg-background/85 backdrop-blur-md px-4 sm:px-6 pt-4",
				className,
			)}
		>
			<div className="max-w-7xl mx-auto flex items-center justify-between gap-2 only:mb-4">
				<div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
					<div className="md:hidden">
						<SidebarTrigger />
					</div>

					<div className="min-w-0 flex-1 overflow-hidden">
						{loading ? (
							<div className="flex flex-col gap-1.75">
								<div className="h-5 my-1 w-48 bg-surface-3 animate-pulse rounded" />
								{subtitle && (
									<div className="h-3 my-0.5 w-24 bg-surface-3 animate-pulse rounded" />
								)}
							</div>
						) : (
							<>
								<Typography variant="h3" truncate className="block w-full overflow-hidden">
									{title}
								</Typography>
								{subtitle && (
									<Typography
										variant="sm"
										color="muted"
										className="block w-full truncate"
									>
										{subtitle}
									</Typography>
								)}
							</>
						)}
					</div>
				</div>

				{actions && (
					<div className="flex items-center gap-1 sm:gap-2 shrink-0">
						{actions}
					</div>
				)}
			</div>

			{tabs && tabs.length > 0 && (
				<nav className="max-w-7xl mx-auto flex gap-1 overflow-x-auto pb-2 -mb-2">
					{tabs.map((tab) => (
						<Link
							key={tab.name}
							href={tab.href}
							className={cn(
								"flex items-center text-sm gap-2 px-3 sm:px-4 py-2 font-medium border-b-2 transition-all -mb-px shrink-0 whitespace-nowrap",
								tab.active
									? "border-primary text-primary"
									: "border-transparent text-ink-muted hover:border-border hover:text-foreground",
							)}
						>
							<tab.icon size={16} className="hidden sm:block" />
							{tab.name}
						</Link>
					))}
				</nav>
			)}
		</header>
	);
}
