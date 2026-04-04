"use client";

import { Calculator, FileSearch } from "lucide-react";
import { Typography } from "@/components/ui/Typography";

interface Props {
	onSelectEstimation: () => void;
	onSelectDevis: () => void;
}

export function MarketingHeroModeSelect({
	onSelectEstimation,
	onSelectDevis,
}: Props) {
	return (
		<div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in zoom-in-95 duration-300">
			<button
				type="button"
				onClick={onSelectEstimation}
				className="group flex cursor-pointer flex-col items-center gap-4 rounded-2xl border border-border bg-surface/80 p-8 text-left shadow-[0_18px_40px_-28px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-all hover:border-primary/40 hover:bg-surface"
			>
				<div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
					<Calculator className="h-7 w-7 text-primary" />
				</div>
				<div className="space-y-1 text-center">
					<div className="text-lg font-bold">Estimer un projet</div>
					<Typography variant="sm" color="muted">
						Obtenez un budget estimatif détaillé grâce à notre IA.
					</Typography>
				</div>
			</button>

			<button
				type="button"
				onClick={onSelectDevis}
				className="group flex cursor-pointer flex-col items-center gap-4 rounded-2xl border border-border bg-surface/80 p-8 text-left shadow-[0_18px_40px_-28px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-all hover:border-primary/40 hover:bg-surface"
			>
				<div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
					<FileSearch className="h-7 w-7 text-primary" />
				</div>
				<div className="space-y-1 text-center">
					<div className="text-lg font-bold">Analyser des devis</div>
					<Typography variant="sm" color="muted">
						Vérifiez vos devis PDF : prix, SIRET, assurances, oublis.
					</Typography>
				</div>
			</button>
		</div>
	);
}
