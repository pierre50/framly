"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface VideoPhaseNoticeProps {
	children: ReactNode;
	action?: ReactNode;
	tone?: "default" | "success" | "danger";
	centered?: boolean;
}

const toneClasses: Record<
	NonNullable<VideoPhaseNoticeProps["tone"]>,
	string
> = {
	default: "border border-border bg-muted/20",
	success:
		"border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20",
	danger: "border border-destructive/30 bg-destructive/5",
};

export function VideoPhaseNotice({
	children,
	action,
	tone = "default",
	centered = false,
}: VideoPhaseNoticeProps) {
	return (
		<div
			className={cn(
				"flex gap-3 rounded-xl p-4",
				toneClasses[tone],
				centered
					? "items-center justify-center"
					: "items-center justify-between",
			)}
		>
			<div className={cn("min-w-0", centered && "text-center")}>{children}</div>
			{action ? <div className="shrink-0">{action}</div> : null}
		</div>
	);
}
