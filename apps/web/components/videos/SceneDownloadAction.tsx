"use client";

import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

interface SceneDownloadActionProps {
	href: string;
	label: string;
	fileName: string;
	className?: string;
}

export function SceneDownloadAction({
	href,
	label,
	fileName,
	className,
}: SceneDownloadActionProps) {
	return (
		<a
			href={href}
			download={fileName}
			target="_blank"
			rel="noreferrer"
			className={cn(
				"flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
				className,
			)}
		>
			<Download className="h-3 w-3" />
			{label}
		</a>
	);
}
