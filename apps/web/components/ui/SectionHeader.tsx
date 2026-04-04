"use client";

import type React from "react";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

interface SectionHeaderProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	action?: React.ReactNode;
	className?: string;
}

export function SectionHeader({
	title,
	description,
	action,
	className,
}: SectionHeaderProps) {
	return (
		<div
			className={cn(
				"flex flex-row items-start justify-between gap-4",
				className,
			)}
		>
			<div className="space-y-1">
				<Typography variant="h3">{title}</Typography>
				{description && (
					<Typography variant="p" color="muted">
						{description}
					</Typography>
				)}
			</div>

			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}
