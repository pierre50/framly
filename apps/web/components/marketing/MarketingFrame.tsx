import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const marketingFrameVariants = cva(
	"relative overflow-hidden rounded-[2rem] border p-8 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.72)] backdrop-blur-xl",
	{
		variants: {
			variant: {
				default: "border-white/8 bg-white/[0.03]",
				panel: "border-border bg-surface/78",
				spotlight:
					"border-primary/24 bg-panel/88 text-white shadow-[0_32px_72px_-28px_rgba(255,0,122,0.26)]",
				ghost: "border-white/8 bg-panel/56",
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
							"bg-[radial-gradient(circle_at_top_left,rgba(255,0,122,0.16),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_38%)]",
						glow === "cyan" &&
							"bg-[radial-gradient(circle_at_top_right,rgba(41,245,255,0.14),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_42%)]",
					)}
				/>
			)}
			<div className="relative">{props.children}</div>
		</div>
	);
}
