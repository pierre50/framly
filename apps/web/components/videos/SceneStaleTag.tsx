"use client";

import { AlertTriangle, Clock3 } from "lucide-react";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface SceneStaleTagProps {
	label: string;
	tone?: "missing" | "stale";
}

export function SceneStaleTag({
	label,
	tone = "stale",
}: SceneStaleTagProps) {
	const Icon = tone === "stale" ? AlertTriangle : Clock3;

	return (
		<div className="flex flex-wrap gap-2">
			<span
				className={cn(
					"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
					tone === "stale"
						? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200"
						: "bg-slate-200 text-slate-700 dark:bg-slate-500/15 dark:text-slate-200",
				)}
			>
				<Icon className="h-3 w-3" />
				<Typography variant="xs" className="text-inherit">
					{label}
				</Typography>
			</span>
		</div>
	);
}
