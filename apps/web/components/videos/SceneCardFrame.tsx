"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SceneCardFrameProps {
	thumbnail: ReactNode;
	header: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	tone?: "default" | "active" | "done" | "error" | "muted";
}

const toneClasses: Record<NonNullable<SceneCardFrameProps["tone"]>, string> = {
	default: "border-border bg-card",
	active: "border-primary/30 bg-primary/5 shadow-sm",
	done: "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20",
	error: "border-destructive/30 bg-destructive/5",
	muted: "border-border bg-muted/20 opacity-60",
};

export function SceneCardFrame({
	thumbnail,
	header,
	children,
	footer,
	tone = "default",
}: SceneCardFrameProps) {
	return (
		<div
			className={cn(
				"flex gap-4 rounded-xl border p-4 transition-all duration-300",
				toneClasses[tone],
			)}
		>
			<div className="shrink-0">{thumbnail}</div>
			<div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
				<div className="flex items-start justify-between gap-2">{header}</div>
				<div className="flex-1">{children}</div>
				{footer ? <div>{footer}</div> : null}
			</div>
		</div>
	);
}
