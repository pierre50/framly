import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import React from "react";
import { cn } from "@/lib/utils";

const marketingTypoVariants = cva("", {
	variants: {
		variant: {
			// Hero page title
			hero: "text-5xl md:text-7xl font-black tracking-[-0.04em] leading-[0.94]",
			// Section headings (h2)
			sectionTitle: "text-4xl md:text-[3.4rem] font-black tracking-[-0.04em] leading-[0.96]",
			// Card/sub-section headings (h3)
			cardTitle: "text-[1.75rem] font-black tracking-[-0.03em] leading-[1]",
			// Large body text used in marketing sections
			body: "text-[1.05rem] md:text-[1.125rem] leading-relaxed",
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
