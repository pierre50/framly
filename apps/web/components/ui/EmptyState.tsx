"use client";

import type { LucideIcon } from "lucide-react";
import type React from "react";
import { Card, CardContent } from "./Card";
import { IconBox } from "./IconBox";
import { Typography } from "./Typography";

interface EmptyStateProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	icon?: LucideIcon;
	className?: string;
	action?: React.ReactNode;
}

export function EmptyState({
	title,
	description,
	icon: Icon,
	action,
}: EmptyStateProps) {
	return (
		<Card variant="muted">
			<CardContent className="flex flex-col items-center justify-center text-center">
				{Icon && (
					<IconBox className="mb-6" size="xl" variant="glass" icon={Icon} />
				)}

				<Typography variant="p" bold color="default">
					{title}
				</Typography>

				{description && (
					<div className="mt-1 max-w-75">
						<Typography variant="sm" color="muted">
							{description}
						</Typography>
					</div>
				)}

				{action && <div className="mt-6">{action}</div>}
			</CardContent>
		</Card>
	);
}
