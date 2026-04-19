import type * as React from "react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { MarketingTypography } from "./MarketingTypography";

interface MarketingSectionHeaderProps {
	eyebrow?: string;
	title: React.ReactNode;
	description?: React.ReactNode;
	align?: "left" | "center";
	className?: string;
	titleClassName?: string;
	descriptionClassName?: string;
}

export function MarketingSectionHeader({
	eyebrow,
	title,
	description,
	align = "left",
	className,
	titleClassName,
	descriptionClassName,
}: MarketingSectionHeaderProps) {
	return (
		<div
			className={cn(
				"space-y-5",
				align === "center" && "mx-auto text-center",
				className,
			)}
		>
			{eyebrow ? (
				<div>
					<Badge
						size="lg"
						variant="outline"
						className="marketing-kicker rounded-full"
					>
						{eyebrow}
					</Badge>
				</div>
			) : null}

			<MarketingTypography
				variant="sectionTitle"
				className={cn("text-balance", titleClassName)}
			>
				{title}
			</MarketingTypography>

			{description ? (
				<MarketingTypography
					variant="body"
					color="muted"
					className={cn("max-w-2xl", align === "center" && "mx-auto", descriptionClassName)}
				>
					{description}
				</MarketingTypography>
			) : null}
		</div>
	);
}
