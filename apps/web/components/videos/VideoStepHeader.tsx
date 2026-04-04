import type { VideoStatus } from "@framly/shared";
import { VIDEO_STEPS } from "@framly/shared";
import type { LucideIcon } from "lucide-react";
import { Typography } from "@/components/ui/Typography";
import { Stepper } from "./Stepper";

interface VideoStepHeaderProps {
	activeIndex: number;
	title: string;
	subtitle?: string;
	icon?: React.ReactNode;
}

export function VideoStepHeader({
	activeIndex,
	title,
	subtitle,
	icon,
}: VideoStepHeaderProps) {
	return (
		<div className="flex items-center justify-between">
			<div className="flex flex-col gap-1">
				<Stepper steps={VIDEO_STEPS} activeIndex={activeIndex} />
				<Typography variant="h3" className="mt-1">
					{title}
				</Typography>
				{subtitle && (
					<Typography variant="sm" color="muted">
						{subtitle}
					</Typography>
				)}
			</div>
			{icon && <div className="shrink-0">{icon}</div>}
		</div>
	);
}
