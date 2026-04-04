"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "./Card";
import { Typography } from "./Typography";

interface MetricCardProps {
	label: string;
	value: number | string;
	icon: LucideIcon;
	tone?: "default" | "success" | "warning" | "error";
	className?: string;
}

const toneClasses = {
	default: "bg-surface-3 text-ink-soft",
	success: "bg-reward-soft text-success",
	warning: "bg-caution-soft text-warning",
	error: "bg-danger-soft text-destructive",
};

export function MetricCard({
	label,
	value,
	icon: Icon,
	tone = "default",
	className,
}: MetricCardProps) {
	return (
		<Card className={className}>
			<CardContent className="flex items-center justify-between p-5">
				<div className="space-y-1">
					<Typography variant="sm" color="muted">
						{label}
					</Typography>
					<Typography variant="h2">{value}</Typography>
				</div>

				<div
					className={cn(
						"flex h-11 w-11 items-center justify-center rounded-2xl",
						toneClasses[tone],
					)}
				>
					<Icon className="h-5 w-5" />
				</div>
			</CardContent>
		</Card>
	);
}
