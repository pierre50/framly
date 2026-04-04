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
				destructive:
					"border-transparent bg-destructive text-destructive-foreground",
				success: "border-transparent bg-success text-success-foreground",
				outline: "border-border text-foreground bg-transparent",

				primaryGlass: "bg-brand-soft border-primary/20 text-primary",
				successGlass: "bg-reward-soft border-success/20 text-success",
				warningGlass: "bg-caution-soft border-warning/20 text-warning",
				destructiveGlass:
					"bg-danger-soft border-destructive/20 text-destructive",

				glass:
					"bg-panel-foreground/10 border-panel-foreground/20 text-panel-foreground backdrop-blur-md",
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
