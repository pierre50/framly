"use client";

import type { SceneStatus } from "@framly/shared";
import { Typography } from "@/components/ui/Typography";
import { SceneStatusBadge } from "./SceneStatusBadge";

interface SceneItemHeaderProps {
	index: number;
	status: SceneStatus;
}

export function SceneItemHeader({ index, status }: SceneItemHeaderProps) {
	return (
		<>
			<Typography variant="sm" className="font-semibold text-foreground/80">
				Scène {index + 1}
			</Typography>
			<SceneStatusBadge status={status} />
		</>
	);
}
