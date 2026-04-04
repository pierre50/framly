import { cn } from "@/lib/utils";

interface StepperProps {
	steps: readonly string[];
	activeIndex: number;
}

export function Stepper({ steps, activeIndex }: StepperProps) {
	return (
		<div className="flex items-center gap-2 text-sm">
			{steps.map((label, i) => {
				const isDone = i < activeIndex;
				const isActive = i === activeIndex;
				return (
					<div key={label} className="flex items-center gap-2">
						<div
							className={cn(
								"flex items-center gap-1.5 font-medium",
								isDone && "text-emerald-600",
								isActive && "text-primary",
								!isDone && !isActive && "text-muted-foreground",
							)}
						>
							<span
								className={cn(
									"w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
									isDone && "bg-emerald-100 text-emerald-700",
									isActive && "bg-primary/10 text-primary",
									!isDone && !isActive && "bg-muted text-muted-foreground",
								)}
							>
								{isDone ? "✓" : i + 1}
							</span>
							{label}
						</div>
						{i < steps.length - 1 && (
							<span className="text-muted-foreground/40">→</span>
						)}
					</div>
				);
			})}
		</div>
	);
}
