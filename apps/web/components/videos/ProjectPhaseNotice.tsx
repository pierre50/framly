"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
	type VideoSurfaceTone,
	videoSurfaceToneClasses,
} from "./videoStyles";

interface ProjectPhaseNoticeProps {
	children: ReactNode;
	action?: ReactNode;
	tone?: Extract<VideoSurfaceTone, "default" | "success" | "danger">;
	centered?: boolean;
}

export function ProjectPhaseNotice({
	children,
	action,
	tone = "default",
	centered = false,
}: ProjectPhaseNoticeProps) {
	return (
		<div
			className={cn(
				"flex gap-3 rounded-xl border p-4",
				videoSurfaceToneClasses[tone],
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
