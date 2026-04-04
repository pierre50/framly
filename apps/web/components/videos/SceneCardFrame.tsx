"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
	type VideoSurfaceTone,
	videoSurfaceToneClasses,
} from "./videoStyles";

interface SceneCardFrameProps {
	thumbnail: ReactNode;
	header: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	tone?: VideoSurfaceTone;
}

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
				videoSurfaceToneClasses[tone],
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
