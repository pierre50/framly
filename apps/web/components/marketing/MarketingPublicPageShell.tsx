import type * as React from "react";
import { cn } from "@/lib/utils";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";

interface MarketingPublicPageShellProps {
	eyebrow?: string;
	title: React.ReactNode;
	description?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
	contentClassName?: string;
	containerSize?: "6xl" | "7xl" | "full";
	variant?: "hero" | "gradient" | "slate";
}

export function MarketingPublicPageShell({
	eyebrow,
	title,
	description,
	children,
	className,
	contentClassName,
	containerSize = "6xl",
	variant = "hero",
}: MarketingPublicPageShellProps) {
	return (
		<MarketingSection
			variant={variant}
			containerSize={containerSize}
			className={cn("pb-16 md:pb-20", className)}
		>
			<div className={cn("space-y-12 md:space-y-14", contentClassName)}>
				<MarketingSectionHeader
					eyebrow={eyebrow}
					title={title}
					description={description}
					align="center"
					className="mx-auto max-w-3xl"
				/>
				{children}
			</div>
		</MarketingSection>
	);
}
