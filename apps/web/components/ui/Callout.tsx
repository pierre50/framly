"use client";

import { ArrowRight, Loader2, type LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "./Card";
import { IconBox } from "./IconBox";
import { Typography } from "./Typography";

interface CalloutProps extends React.HTMLAttributes<HTMLDivElement> {
	variant?:
		| "default"
		| "muted"
		| "dark"
		| "dark-glass"
		| "dashed"
		| "error"
		| "ghost"
		| "minimal";
	size?: "default" | "lg";
	icon?: LucideIcon;
	iconVariant?: "primary" | "error" | "success" | "warning" | "muted";
	isClickable?: boolean;
	showArrow?: boolean;
	actionText?: string;
	loading?: boolean;
}

export const Callout = React.forwardRef<HTMLDivElement, CalloutProps>(
	(
		{
			className,
			variant = "default",
			size = "default",
			iconVariant = "muted",
			isClickable,
			showArrow = true,
			loading,
			icon: Icon,
			actionText,
			children,
			...props
		},
		ref,
	) => {
		const iconBoxSize = size === "lg" ? "xl" : "md";

		return (
			<Card
				ref={ref}
				variant={variant}
				className={cn(
					"flex flex-row items-start gap-4 group",
					variant === "minimal" ? "p-0" : size === "default" ? "p-3" : "p-5",
					isClickable &&
						"cursor-pointer transition-all hover:border-primary/50",
					className,
				)}
				{...props}
			>
				{Icon && (
					<IconBox
						icon={Icon}
						variant={iconVariant}
						size={iconBoxSize}
						className="shrink-0"
					/>
				)}

				<div className="flex-1 flex flex-col gap-2 min-w-0 w-full h-full">
					{children}
				</div>

				{loading && (
					<div className="shrink-0 self-center pl-2">
						<Loader2 size={16} className="animate-spin text-muted-foreground" />
					</div>
				)}
				{isClickable && showArrow && (
					<div className="shrink-0 self-center flex items-center gap-2 pl-2">
						{actionText && (
							<Typography
								variant="sm"
								color={variant === "dark-glass" ? "white" : "muted"}
								className="transition-colors group-hover:text-primary"
							>
								{actionText}
							</Typography>
						)}
						<ArrowRight
							size={16}
							className={cn(
								"transition-colors",
								variant === "dark-glass"
									? "text-panel-foreground"
									: "text-muted-foreground",
								"group-hover:text-primary",
							)}
						/>
					</div>
				)}
			</Card>
		);
	},
);
Callout.displayName = "Callout";
