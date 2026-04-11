"use client";

import { Typography } from "@/components/ui/Typography";

interface SceneStaleTagProps {
	label: string;
}

export function SceneStaleTag({ label }: SceneStaleTagProps) {
	return (
		<div className="flex flex-wrap gap-2">
			<span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
				<Typography variant="xs" className="text-inherit">
					{label}
				</Typography>
			</span>
		</div>
	);
}
