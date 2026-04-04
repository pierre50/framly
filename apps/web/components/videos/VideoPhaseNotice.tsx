"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
	type VideoSurfaceTone,
	videoSurfaceToneClasses,
} from "./videoStyles";

interface VideoPhaseNoticeProps {
	children: ReactNode;
	action?: ReactNode;
	tone?: Extract<VideoSurfaceTone, "default" | "success" | "danger">;
	centered?: boolean;
}

export function VideoPhaseNotice({
	children,
	action,
	tone = "default",
	centered = false,
}: VideoPhaseNoticeProps) {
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
