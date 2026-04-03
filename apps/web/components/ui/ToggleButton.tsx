import { cn } from "@/lib/utils";

interface ToggleButtonProps {
	selected: boolean;
	disabled?: boolean;
	onClick: () => void;
	className?: string;
	children: React.ReactNode;
}

export function ToggleButton({
	selected,
	disabled,
	onClick,
	className,
	children,
}: ToggleButtonProps) {
	return (
		<button
			type="button"
			disabled={disabled}
			onClick={onClick}
			className={cn(
				"border transition-all font-medium rounded-(--radius)",
				selected
					? "border-primary bg-primary/5 text-primary shadow-sm"
					: "border-border hover:border-primary/40 hover:bg-muted/40 text-foreground",
				disabled && "opacity-50 cursor-not-allowed",
				className,
			)}
		>
			{children}
		</button>
	);
}
