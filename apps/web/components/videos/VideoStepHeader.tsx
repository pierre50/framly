"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { Stepper } from "./Stepper";

interface VideoStepHeaderProps {
	activeIndex: number;
	title: string;
	subtitle?: string;
	reviewNotice?: string;
}

export function VideoStepHeader({
	activeIndex,
	title,
	subtitle,
	reviewNotice,
}: VideoStepHeaderProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	return (
		<div className="min-w-0 flex flex-col gap-1">
			<Stepper steps={copy.steps} activeIndex={activeIndex} />
			<Typography variant="h3" className="mt-1">
				{title}
			</Typography>
			{subtitle ? (
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			) : null}
			{reviewNotice ? (
				<Typography variant="sm" className="text-primary">
					{reviewNotice}
				</Typography>
			) : null}
		</div>
	);
}
