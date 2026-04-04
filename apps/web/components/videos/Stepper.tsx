import { cn } from "@/lib/utils";

interface StepperProps {
	steps: readonly string[];
	activeIndex: number;
}

export function Stepper({ steps, activeIndex }: StepperProps) {

	return (
		<div className="flex items-center">
			{steps.map((label, i) => {
				const isDone = i < activeIndex;
				const isActive = i === activeIndex;

				return (
					<div key={label} className="flex items-center">
						<div
							className={cn(
								"flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm",
								isActive && "bg-muted border border-border",
							)}
						>
							<span
								className={cn(
									"w-[22px] h-[22px] rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0",
									isDone && "bg-emerald-100 text-emerald-700",
									isActive && "bg-primary/10 text-primary",
									!isDone && !isActive && "bg-muted text-muted-foreground",
								)}
							>
								{isDone ? "✓" : i + 1}
							</span>
							<div className="flex flex-col leading-tight">
								<span
									className={cn(
										"font-medium",
										isDone && "text-emerald-600",
										isActive && "text-foreground",
										!isDone && !isActive && "text-muted-foreground",
									)}
								>
									{label}
								</span>
								<span className="text-[11px] text-muted-foreground">
									{isDone ? "Complété" : isActive ? "En cours" : "À venir"}
								</span>
							</div>
						</div>

						{i < steps.length - 1 && (
							<div className="flex items-center gap-0.5 px-1">
								<span className="w-1 h-1 rounded-full bg-border" />
								<span className="w-4 h-px bg-border" />
								<span className="w-1 h-1 rounded-full bg-border" />
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
}
