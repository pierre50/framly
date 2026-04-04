"use client";

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const inputVariants = cva(
	"flex w-full rounded-(--radius) border bg-background px-3 py-2 text-base transition-all file:border-0 file:bg-transparent file:text-base file:font-medium placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
	{
		variants: {
			variant: {
				default:
					"border-border bg-surface text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary",
				muted:
					"bg-surface-2 border-border text-muted-foreground cursor-not-allowed",
				error:
					"border-destructive bg-danger-soft text-foreground placeholder:text-destructive/55 focus-visible:ring-destructive/20 focus-visible:border-destructive",
			},
			size: {
				default: "h-10",
				sm: "h-9 px-2 text-sm",
				lg: "h-12 px-4",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);

export interface InputProps
	extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
		VariantProps<typeof inputVariants> {
	error?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
	({ className, variant, size, error, type, ...props }, ref) => {
		return (
			<input
				type={type}
				className={cn(
					inputVariants({
						variant: error
							? "error"
							: props.readOnly || props.disabled
								? "muted"
								: variant,
						size,
						className,
					}),
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);
Input.displayName = "Input";

export { Input };
