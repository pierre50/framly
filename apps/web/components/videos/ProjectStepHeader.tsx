"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { Stepper, type StepperStepStatus } from "./Stepper";

interface ProjectStepHeaderProps {
	activeIndex: number;
	title: string;
	subtitle?: string;
	notice?: string;
	steps?: readonly string[];
	onStepClick?: (index: number) => void;
	isStepClickable?: (index: number) => boolean;
	stepStatuses?: readonly StepperStepStatus[];
}

export function ProjectStepHeader({
	activeIndex,
	title,
	subtitle,
	notice,
	steps,
	onStepClick,
	isStepClickable,
	stepStatuses,
}: ProjectStepHeaderProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	return (
		<div className="min-w-0 flex flex-col gap-1">
			<Stepper
				steps={steps ?? copy.steps}
				activeIndex={activeIndex}
				onStepClick={onStepClick}
				isStepClickable={isStepClickable}
				stepStatuses={stepStatuses}
			/>
			<Typography variant="h3" className="mt-1">
				{title}
			</Typography>
			{subtitle ? (
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			) : null}
			{notice ? (
				<Typography variant="sm" className="text-primary">
					{notice}
				</Typography>
			) : null}
		</div>
	);
}
