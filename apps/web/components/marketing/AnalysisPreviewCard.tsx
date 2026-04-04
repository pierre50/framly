import type * as React from "react";
import { cn } from "@/lib/utils";

interface AnalysisPreviewCardProps {
	children: React.ReactNode;
	className?: string;
}

export function AnalysisPreviewCard({
	children,
	className,
}: AnalysisPreviewCardProps) {
	return (
		<div className={cn("relative group w-full", className)}>
			<div className="max-h-96 overflow-hidden transition-all duration-300">
				<div className="group-hover:opacity-100 transition-opacity duration-500">
					{children}
				</div>
			</div>

			<div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-40 items-end justify-center bg-gradient-to-t from-background via-background/80 to-transparent pb-8" />
		</div>
	);
}
