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
	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (disabled) return;
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		onClick();
	};

	return (
		<div
			role="button"
			tabIndex={disabled ? -1 : 0}
			aria-pressed={selected}
			aria-disabled={disabled}
			onClick={disabled ? undefined : onClick}
			onKeyDown={handleKeyDown}
			className={cn(
				"flex items-center justify-center border text-center transition-all font-medium rounded-(--radius)",
				selected
					? "border-primary bg-primary/5 text-primary shadow-sm"
					: "border-border hover:border-primary/40 hover:bg-muted/40 text-foreground",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
				disabled && "opacity-50 cursor-not-allowed",
				className,
			)}
		>
			{children}
		</div>
	);
}
