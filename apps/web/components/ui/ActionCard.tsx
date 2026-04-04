"use client";

import type React from "react";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

interface ActionCardProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	action?: React.ReactNode;
	className?: string;
}

export function ActionCard({
	title,
	description,
	action,
	className,
}: ActionCardProps) {
	return (
		<div className={cn("rounded-2xl border border-border bg-surface p-4", className)}>
			<Typography bold>{title}</Typography>
			{description && (
				<Typography variant="sm" color="muted" className="mt-1">
					{description}
				</Typography>
			)}
			{action && <div className="mt-4">{action}</div>}
		</div>
	);
}
