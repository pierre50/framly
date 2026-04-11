"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/Sidebar";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface NewProjectButtonProps {
	variant?: "sidebar" | "default";
	className?: string;
}

export function NewProjectButton({
	variant = "default",
	className,
}: NewProjectButtonProps) {
	const router = useRouter();
	const { copy } = useLanguage();

	const handleClick = () => router.push("/projects/new");

	const content = (
		<>
			<Plus className="h-4 w-4" />
			<span>{copy.dashboard.newVideo.label}</span>
		</>
	);

	return (
		<>
			{variant === "sidebar" ? (
				<SidebarMenu className={cn("px-2", className)}>
					<SidebarMenuItem>
						<SidebarMenuButton
							onClick={handleClick}
							tooltip={copy.dashboard.newVideo.label}
							className="cursor-pointer"
						>
							{content}
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			) : (
				<Button
					onClick={handleClick}
					className={cn("gap-2 shadow-sm", className)}
					variant="primary"
				>
					{content}
				</Button>
			)}
		</>
	);
}
