"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/Sidebar";
import { cn } from "@/lib/utils";

interface NewVideoButtonProps {
	variant?: "sidebar" | "default";
	className?: string;
}

export function NewVideoButton({
	variant = "default",
	className,
}: NewVideoButtonProps) {
	const router = useRouter();

	const handleClick = () => router.push("/videos/new");

	const content = (
		<>
			<Plus className="h-4 w-4" />
			<span>Nouvelle vidéo</span>
		</>
	);

	return (
		<>
			{variant === "sidebar" ? (
				<SidebarMenu className={cn("px-2", className)}>
					<SidebarMenuItem>
						<SidebarMenuButton
							onClick={handleClick}
							tooltip="Nouvelle vidéo"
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
