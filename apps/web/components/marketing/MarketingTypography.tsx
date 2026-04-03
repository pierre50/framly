import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import React from "react";
import { cn } from "@/lib/utils";

const marketingTypoVariants = cva("", {
	variants: {
		variant: {
			// Hero page title
			hero: "text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05]",
			// Section headings (h2)
			sectionTitle: "text-4xl md:text-5xl font-extrabold tracking-tighter",
			// Card/sub-section headings (h3)
			cardTitle: "text-2xl font-bold",
			// Large body text used in marketing sections
			body: "text-xl leading-relaxed",
			// Tiny all-caps label (badge sub-text, overline)
			overline: "text-[10px] uppercase font-extrabold tracking-[0.2em]",
			// Stat value in CTA badges
			stat: "font-bold text-lg md:text-xl tracking-tighter uppercase",
		},
		color: {
			default: "text-foreground",
			muted: "text-muted-foreground",
			mutedDark: "text-muted-dark",
			primary: "text-primary",
			white: "text-white",
		},
	},
	defaultVariants: {
		variant: "body",
		color: "default",
	},
});

const variantTagMap = {
	hero: "h1",
	sectionTitle: "h2",
	cardTitle: "h3",
	body: "p",
	overline: "span",
	stat: "span",
} as const;

interface MarketingTypographyProps
	extends Omit<React.HTMLAttributes<HTMLElement>, "color">,
		VariantProps<typeof marketingTypoVariants> {
	asChild?: boolean;
}

export const MarketingTypography = React.forwardRef<
	HTMLElement,
	MarketingTypographyProps
>(
	(
		{
			className,
			variant = "body",
			color = "default",
			asChild = false,
			...props
		},
		ref,
	) => {
		const Tag = asChild
			? Slot
			: variantTagMap[variant as keyof typeof variantTagMap] || "p";

		return (
			<Tag
				className={cn(marketingTypoVariants({ variant, color }), className)}
				ref={ref as any}
				{...props}
			/>
		);
	},
);

MarketingTypography.displayName = "MarketingTypography";
