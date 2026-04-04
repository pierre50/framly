import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

export const cardVariants = cva(
	"ds-card rounded-(--radius) border shadow-sm transition-all duration-200 overflow-hidden",
	{
		variants: {
			variant: {
				default: "bg-card text-foreground border-border",
				muted: "bg-surface-2 border-transparent shadow-none",
				ghost: "bg-transparent border-none shadow-none",
				dark: "bg-panel text-panel-foreground border-sidebar-border shadow-xl",
				"dark-glass":
					"bg-panel-foreground/10 backdrop-blur-md border-panel-foreground/10 text-panel-foreground shadow-2xl",
				dashed:
					"bg-surface-2 border-2 border-dashed border-border shadow-none",
				error:
					"bg-danger-soft border-danger-strong/20 shadow-none [&_h3]:text-destructive",
				minimal: "bg-transparent border-transparent shadow-none p-0",
			},
		},
		defaultVariants: {
			variant: "default",
		},
		compoundVariants: [
			{
				variant: "minimal",
				className: "p-0",
			},
		],
	},
);

interface CardTypographyProps
	extends Omit<React.HTMLAttributes<HTMLDivElement>, "color"> {
	asChild?: boolean;
}

interface CardProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
	({ className, variant, ...props }, ref) => (
		<div
			ref={ref}
			className={cn(cardVariants({ variant, className }))}
			{...props}
		/>
	),
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
	<div
		ref={ref}
		className={cn("flex flex-col space-y-1.5 p-6", className)}
		{...props}
	/>
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLDivElement, CardTypographyProps>(
	({ className, asChild, ...props }, ref) => {
		return (
			<Typography
				ref={ref}
				variant="h3"
				asChild={asChild}
				className={cn(className)}
				{...props}
			/>
		);
	},
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLDivElement, CardTypographyProps>(
	({ className, asChild, ...props }, ref) => {
		return (
			<Typography
				ref={ref}
				variant="p"
				asChild={asChild}
				className={cn(className)}
				{...props}
			/>
		);
	},
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
	<div ref={ref} className={cn("p-6 pt-0 first:pt-6", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
	HTMLDivElement,
	React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
	<div
		ref={ref}
		className={cn("flex items-center p-6 pt-0", className)}
		{...props}
	/>
));
CardFooter.displayName = "CardFooter";

export {
	Card,
	CardHeader,
	CardFooter,
	CardTitle,
	CardDescription,
	CardContent,
};
