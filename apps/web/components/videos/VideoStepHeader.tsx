"use client";

import { VIDEO_STEPS } from "@framly/shared";
import type { ReactNode } from "react";
import { Typography } from "@/components/ui/Typography";
import { Stepper } from "./Stepper";

interface VideoStepHeaderProps {
	activeIndex: number;
	title: string;
	subtitle?: string;
	trailing?: ReactNode;
}

export function VideoStepHeader({
	activeIndex,
	title,
	subtitle,
	trailing,
}: VideoStepHeaderProps) {
	return (
		<div className="flex items-start justify-between gap-4">
			<div className="flex flex-col gap-1">
				<Stepper steps={VIDEO_STEPS} activeIndex={activeIndex} />
				<Typography variant="h3" className="mt-1">
					{title}
				</Typography>
				{subtitle ? (
					<Typography variant="sm" color="muted">
						{subtitle}
					</Typography>
				) : null}
			</div>
			{trailing ? <div className="shrink-0 pt-1">{trailing}</div> : null}
		</div>
	);
}
