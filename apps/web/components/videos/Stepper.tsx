"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Check } from "lucide-react";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface StepperProps {
	steps: readonly string[];
	activeIndex: number;
	onStepClick?: (index: number) => void;
	isStepClickable?: (index: number) => boolean;
	isStepUnlockedAfterReturn?: (index: number) => boolean;
}

export function Stepper({
	steps,
	activeIndex,
	onStepClick,
	isStepClickable,
	isStepUnlockedAfterReturn,
}: StepperProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const lastCompletedIndex = Math.min(activeIndex - 1, steps.length - 1);
	const currentIndex = Math.min(activeIndex, steps.length - 1);
	const allStepsCompleted = activeIndex >= steps.length;

	return (
		<div className="w-full overflow-x-auto pb-1">
			<div className="flex min-w-max items-start gap-3">
				{steps.map((label, i) => {
					const isDone = allStepsCompleted || i <= lastCompletedIndex;
					const isActive = !allStepsCompleted && i === currentIndex;
					const isUnlockedAfterReturn =
						!isDone && !isActive && Boolean(isStepUnlockedAfterReturn?.(i));
					const isUpcoming = !isDone && !isActive && !isUnlockedAfterReturn;
					const canClick = Boolean(onStepClick && isStepClickable?.(i));
					const status = isDone
						? copy.stepper.completed
						: isActive
							? copy.stepper.current
							: isUnlockedAfterReturn
								? copy.stepper.unlockedAfterReturn
								: copy.stepper.upcoming;

					return (
						<button
							key={label}
							type="button"
							onClick={canClick ? () => onStepClick?.(i) : undefined}
							disabled={!canClick}
							className={cn(
								"flex min-w-28 flex-1 select-none flex-col gap-2.5 text-left",
								canClick ? "cursor-pointer" : "cursor-default",
							)}
						>
							<div className="flex items-center gap-2">
								<span
									className={cn(
										"flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
										isDone &&
											"border-success/25 bg-reward-soft text-success",
										isActive &&
											"border-primary/25 bg-primary text-primary-foreground shadow-sm shadow-primary/15",
										isUnlockedAfterReturn &&
											"border-warning/25 bg-caution-soft text-warning",
										isUpcoming &&
											"border-border bg-surface text-ink-muted",
									)}
									aria-current={isActive ? "step" : undefined}
								>
									{isDone ? <Check className="h-4 w-4" /> : i + 1}
								</span>
								{i < steps.length - 1 ? (
									<span
										className={cn(
											"h-1 flex-1 rounded-full",
											i < activeIndex
												? "bg-progress-fill/70"
												: "bg-progress-track",
										)}
									/>
								) : null}
							</div>

							<Typography
								variant="sm"
								bold
								className={cn(
									"leading-tight",
									isDone && "text-success",
									isActive && "text-foreground",
									isUnlockedAfterReturn && "text-warning",
									isUpcoming && "text-ink-muted",
								)}
							>
								{label}
							</Typography>
							<Typography
								variant="xs"
								className={cn(
									"uppercase tracking-[0.12em]",
									isDone && "text-success/80",
									isActive && "text-primary/80",
									isUnlockedAfterReturn && "text-warning/85",
									isUpcoming && "text-muted-foreground/80",
								)}
							>
								{status}
							</Typography>
						</button>
					);
				})}
			</div>
		</div>
	);
}
