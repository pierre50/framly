import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const iconBoxVariants = cva(
	"shrink-0 flex items-center justify-center rounded-[calc(var(--radius))] transition-colors",
	{
		variants: {
			variant: {
				primary: "bg-primary/10 text-blue-700 dark:text-blue-400",
				glass: "bg-white text-slate-600 border border-slate-200",
				error: "bg-destructive/10 text-red-700 dark:text-red-400",
				warning: "bg-warning/10 text-amber-800 dark:text-amber-400",
				success: "bg-success/10 text-emerald-700 dark:text-emerald-400",
				muted: "bg-muted/50 text-slate-600",
				dark: "bg-white/10 text-white border-white/20",
			},
			size: {
				sm: "h-6 w-6",
				md: "h-8 w-8",
				lg: "h-10 w-10",
				xl: "h-12 w-12",
				giant: "h-20 w-20",
			},
		},
		defaultVariants: {
			variant: "muted",
			size: "md",
		},
	},
);

interface IconBoxProps extends VariantProps<typeof iconBoxVariants> {
	icon?: LucideIcon;
	rank?: number;
	className?: string;
	iconClassName?: string;
}

export function IconBox({
	icon: Icon,
	variant,
	rank,
	size = "md",
	className,
	iconClassName,
}: IconBoxProps) {
	const iconSizes = {
		sm: "h-3.5 w-3.5",
		md: "h-4 w-4",
		lg: "h-5 w-5",
		xl: "h-6 w-6",
		giant: "h-10 w-10",
	};

	const textSizes = {
		sm: "text-[10px]",
		md: "text-[13px]",
		lg: "text-[16px]",
		xl: "text-[20px]",
		giant: "text-[34px]",
	};

	return (
		<div className={cn(iconBoxVariants({ variant, size }), className)}>
			{Icon ? (
				<Icon className={cn(iconSizes[size || "md"], iconClassName)} />
			) : (
				<span
					className={cn(
						"font-bold leading-none tracking-tighter",
						textSizes[size || "md"],
					)}
				>
					{rank}
				</span>
			)}
		</div>
	);
}
