"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { IconBox } from "./IconBox";

const alertVariants = cva(
	"relative w-full rounded-(--radius) border py-2 px-4 flex gap-3 items-start antialiased",
	{
		variants: {
			variant: {
				default: "bg-surface-2 border-border text-foreground",
				primary: "bg-brand-soft border-primary/20 text-foreground",
				error: "bg-danger-soft border-destructive/20 text-foreground",
				success: "bg-reward-soft border-success/20 text-foreground",
				warning: "bg-caution-soft border-warning/20 text-foreground",
				info: "bg-info-soft border-info/20 text-foreground",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

interface AlertProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof alertVariants> {
	icon?: LucideIcon;
	title?: string;
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
	({ className, variant, icon: Icon, title, children, ...props }, ref) => {
		return (
			<div
				ref={ref}
				role="alert"
				className={cn(alertVariants({ variant }), className)}
				{...props}
			>
				{Icon && <IconBox icon={Icon} variant={variant as any} size="sm" />}

				<div className="flex-1 flex flex-col gap-1">
					{title && (
						<span className="font-bold text-base leading-none tracking-tight">
							{title}
						</span>
					)}
					<div className="text-base leading-relaxed">{children}</div>
				</div>
			</div>
		);
	},
);
Alert.displayName = "Alert";
