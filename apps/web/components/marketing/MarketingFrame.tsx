import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const marketingFrameVariants = cva(
	"relative overflow-hidden rounded-[2rem] p-8",
	{
		variants: {
			variant: {
				default: "marketing-card",
				panel: "marketing-card",
				spotlight: "marketing-card border-primary/18",
				ghost: "marketing-card-soft",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

interface MarketingFrameProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof marketingFrameVariants> {
	glow?: "primary" | "cyan" | "none";
}

export function MarketingFrame({
	className,
	variant,
	glow = "none",
	...props
}: MarketingFrameProps) {
	return (
		<div className={cn(marketingFrameVariants({ variant }), className)} {...props}>
			{glow !== "none" && (
				<div
					className={cn(
						"pointer-events-none absolute inset-0",
						glow === "primary" &&
							"bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.12),transparent_34%),linear-gradient(180deg,hsl(var(--foreground)/0.03),transparent_38%)]",
						glow === "cyan" &&
							"bg-[radial-gradient(circle_at_top_right,hsl(var(--brand-strong)/0.1),transparent_30%),linear-gradient(180deg,hsl(var(--foreground)/0.03),transparent_42%)]",
					)}
				/>
			)}
			<div className="relative">{props.children}</div>
		</div>
	);
}
