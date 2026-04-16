"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SceneThumbnailPanelProps {
	children: ReactNode;
	overlay?: ReactNode;
	className?: string;
}

export function SceneThumbnailPanel({
	children,
	overlay,
	className,
}: SceneThumbnailPanelProps) {
	return (
		<div
			className={cn(
				"group relative flex h-32 w-18 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted",
				className,
			)}
		>
			{children}
			{overlay}
		</div>
	);
}
