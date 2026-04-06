"use client";

import type { LucideIcon } from "lucide-react";
import { IconBox } from "@/components/ui/IconBox";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface PricingStatCardProps {
	icon: LucideIcon;
	label: string;
	value: string | number;
	description?: string;
	className?: string;
}

export function PricingStatCard({
	icon,
	label,
	value,
	description,
	className,
}: PricingStatCardProps) {
	return (
		<div
			className={cn(
				"rounded-[calc(var(--radius)+0.25rem)] border border-border bg-surface-2 p-5",
				className,
			)}
		>
			<div className="flex items-center gap-3">
				<IconBox icon={icon} size="xl" variant="primary" />
				<div className="space-y-1">
					<Typography variant="sm" color="muted">
						{label}
					</Typography>
					<Typography variant="h1" color="primary">
						{value}
					</Typography>
				</div>
			</div>

			{description && (
				<Typography color="muted" className="mt-4">
					{description}
				</Typography>
			)}
		</div>
	);
}
