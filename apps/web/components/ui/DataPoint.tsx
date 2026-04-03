"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

interface DataPointProps {
	icon: LucideIcon;
	label: string;
	value?: string | number | null;
	className?: string;
}

/**
 * DataPoint : Affiche une information extraite avec icône, label et valeur.
 * Utilisé pour les métadonnées de projet, d'entreprise ou de devis.
 */
export function DataPoint({
	icon: Icon,
	label,
	value,
	className,
}: DataPointProps) {
	if (value === undefined || value === null || value === "") return null;

	return (
		<div
			className={cn("flex items-center gap-3 group transition-all", className)}
		>
			<Icon className="h-4 w-4 text-muted-foreground" />

			<div className="min-w-0 flex flex-col">
				<Typography variant="sm" color="muted">
					{label}
				</Typography>

				<Typography variant="p">{value}</Typography>
			</div>
		</div>
	);
}
