"use client";

import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InlineActionProps
	extends ButtonHTMLAttributes<HTMLButtonElement> {
	icon: LucideIcon;
	spinning?: boolean;
}

export function InlineAction({
	icon: Icon,
	spinning = false,
	className,
	children,
	...props
}: InlineActionProps) {
	return (
		<button
			type="button"
			className={cn(
				"flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<Icon className={cn("h-3 w-3", spinning && "animate-spin")} />
			{children}
		</button>
	);
}
