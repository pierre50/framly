import { cva, type VariantProps } from "class-variance-authority";
import { Loader2, type LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-(--radius) ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 font-medium",
	{
		variants: {
			variant: {
				primary:
					"bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90 hover:shadow-primary/30",
				primaryGlass:
					"bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/30",

				destructive:
					"bg-destructive text-white shadow-lg shadow-red-200 hover:bg-red-600",
				destructiveGlass:
					"bg-destructive/10 text-destructive border border-destructive/20 hover:bg-red-100",

				success:
					"bg-success text-white shadow-lg shadow-emerald-200 hover:bg-emerald-600",
				successGlass:
					"bg-success/10 text-success border border-success/20 hover:bg-emerald-100",

				outline:
					"border-2 border-slate-200 bg-transparent hover:border-primary hover:bg-primary/5 hover:text-primary",
				secondary: "bg-muted/50 text-foreground hover:bg-slate-200",
				ghost: "hover:bg-muted/50 hover:text-foreground",
				ghostDark: "hover:bg-muted/10 text-muted-dark hover:text-white",
				link: "text-primary",
			},
			shape: {
				default: "rounded-(--radius)",
				pill: "rounded-full",
				square: "rounded-none",
			},
			fullWidth: {
				true: "w-full",
				false: "w-auto",
			},
			size: {
				default: "h-10 px-4 py-2",
				sm: "h-8 px-3 text-sm",
				lg: "h-12 px-8",
				icon: "h-10 w-10 min-w-10 min-h-10 p-0 gap-0 shrink-0 aspect-square",
				smallicon: "h-7 w-7 min-w-7 min-h-7 p-0 gap-0 shrink-0 aspect-square",
			},
		},
		defaultVariants: {
			variant: "primary",
			size: "default",
			shape: "default",
		},
	},
);

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	loading?: boolean;
	leftIcon?: LucideIcon;
	rightIcon?: LucideIcon;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	(
		{
			className,
			variant,
			size,
			shape,
			fullWidth,
			loading,
			leftIcon: LeftIcon,
			rightIcon: RightIcon,
			children,
			disabled,
			...props
		},
		ref,
	) => {
		return (
			<button
				className={cn(
					buttonVariants({ variant, size, shape, fullWidth, className }),
					disabled || loading ? "cursor-not-allowed" : "cursor-pointer",
				)}
				ref={ref}
				disabled={loading || disabled}
				{...props}
			>
				<div className="flex items-center gap-2">
					{loading && <Loader2 className="animate-spin" />}

					{!loading && LeftIcon && <LeftIcon />}

					{children}

					{!loading && RightIcon && <RightIcon />}
				</div>
			</button>
		);
	},
);
Button.displayName = "Button";

export { Button, buttonVariants };
