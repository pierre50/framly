import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import React from "react";
import { cn } from "@/lib/utils";

const typoVariants = cva("", {
	variants: {
		variant: {
			// Headings
			h1: "text-3xl font-bold",
			h2: "text-2xl font-semibold",
			h3: "text-lg font-semibold",

			// Body
			p: "font-normal",
			div: "font-normal",
			sm: "block text-sm font-normal",
			xs: "block text-xs font-normal",
		},
		color: {
			default: "text-foreground",
			muted: "text-muted-foreground",
			mutedDark: "text-ink-muted",
			primary: "text-primary",
			success: "text-success",
			error: "text-destructive",
			warning: "text-warning",
			white: "text-panel-foreground",
		},
		italic: {
			true: "italic",
		},
		bold: {
			true: "font-medium",
		},
		truncate: {
			true: "truncate",
		},
	},
	defaultVariants: {
		variant: "p",
		color: "default",
	},
});

interface TypographyProps
	extends Omit<React.HTMLAttributes<HTMLElement>, "color">,
		VariantProps<typeof typoVariants> {
	asChild?: boolean;
	children?: React.ReactNode;
}

const variantMapping = {
	h1: "h1",
	h2: "h2",
	h3: "h3",
	h4: "h4",
	p: "p",
	label: "label",
	xs: "span",
	sm: "span",
	div: "div",
} as const;

export const Typography = React.forwardRef<HTMLElement, TypographyProps>(
	(
		{
			className,
			variant = "p",
			color = "default",
			italic,
			bold,
			truncate,
			asChild = false,
			...props
		},
		ref,
	) => {
		const Tag = (
			asChild
				? Slot
				: variantMapping[variant as keyof typeof variantMapping] || "span"
		) as React.ComponentType<
			React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> }
		>;

		return (
			<Tag
				className={cn(
					typoVariants({ variant, color, italic, bold, truncate }),
					className,
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);

Typography.displayName = "Typography";
