"use client";

import { VIDEO_STEPS } from "@framly/shared";
import { Typography } from "@/components/ui/Typography";
import { Stepper } from "./Stepper";

interface VideoStepHeaderProps {
	activeIndex: number;
	title: string;
	subtitle?: string;
}

export function VideoStepHeader({
	activeIndex,
	title,
	subtitle,
}: VideoStepHeaderProps) {
	return (
		<div className="min-w-0 flex flex-col gap-1">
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
	);
}
