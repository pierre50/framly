"use client";

import { cn } from "@/lib/utils";

interface AudioWaveformProps {
	className?: string;
}

export function AudioWaveform({ className }: AudioWaveformProps) {
	return (
		<div className={cn("absolute bottom-3 flex items-end gap-1", className)}>
			<span className="h-2 w-1 rounded-full bg-success/70" />
			<span className="h-4 w-1 rounded-full bg-success/85" />
			<span className="h-3 w-1 rounded-full bg-success/70" />
			<span className="h-5 w-1 rounded-full bg-success/85" />
			<span className="h-2 w-1 rounded-full bg-success/70" />
		</div>
	);
}
