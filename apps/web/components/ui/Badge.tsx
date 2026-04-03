import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
	"ds-badge inline-flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-medium",
	{
		variants: {
			variant: {
				primary:
					"border-transparent bg-primary text-primary-foreground shadow-sm",
				secondary: "border-transparent bg-muted/50 text-muted-foreground",
				destructive: "border-transparent bg-destructive text-white",
				success: "border-transparent bg-success text-white",
				outline: "border-slate-200 text-foreground bg-transparent",

				primaryGlass: "bg-primary/10 border-primary/20 text-blue-700",
				successGlass: "bg-success/10 border-success/20 text-emerald-700",
				warningGlass: "bg-warning/10 border-warning/20 text-amber-900",
				destructiveGlass:
					"bg-destructive/10 border-destructive/20 text-red-700",

				glass:
					"bg-white/10 border-white/20 text-muted-foreground backdrop-blur-md",
			},
			shape: {
				default: "rounded-(--radius)",
				pill: "rounded-full",
				square: "rounded-none",
			},
			size: {
				default: "px-2.5 py-0.5 text-sm font-normal",
				xs: "text-sm font-normal px-1.5 py-0.5",
				lg: "px-3 py-1 tex-sm font-normal",
			},
			fullWidth: {
				true: "w-full justify-center",
				false: "w-fit",
			},
		},
		defaultVariants: {
			variant: "secondary",
			size: "default",
			shape: "default",
			fullWidth: false,
		},
	},
);

export interface BadgeProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof badgeVariants> {}

function Badge({
	className,
	variant,
	shape,
	size,
	fullWidth,
	...props
}: BadgeProps) {
	return (
		<div
			className={cn(
				badgeVariants({ variant, size, shape, fullWidth }),
				className,
			)}
			{...props}
		/>
	);
}

export { Badge, badgeVariants };
