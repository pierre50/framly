"use client";

import type { LucideIcon } from "lucide-react";
import { IconBox } from "@/components/ui/IconBox";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface PricingFeatureCardProps {
	icon: LucideIcon;
	title: string;
	description: string;
	className?: string;
}

export function PricingFeatureCard({
	icon,
	title,
	description,
	className,
}: PricingFeatureCardProps) {
	return (
		<div
			className={cn(
				"rounded-[calc(var(--radius)+0.25rem)] border border-border bg-surface-2 p-4",
				className,
			)}
		>
			<div className="flex items-start gap-3">
				<IconBox icon={icon} variant="glass" />
				<div className="space-y-1">
					<Typography bold>{title}</Typography>
					<Typography variant="sm" color="muted">
						{description}
					</Typography>
				</div>
			</div>
		</div>
	);
}
