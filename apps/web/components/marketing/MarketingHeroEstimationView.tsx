"use client";

import type { PreventStartAnalyzeFn } from "@framly/shared";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface Props {
	onBack: () => void;
	preventStartAnalyze: PreventStartAnalyzeFn;
}

export function MarketingHeroEstimationView({
	onBack,
	preventStartAnalyze,
}: Props) {
	return (
		<div className="w-full max-w-4xl animate-in fade-in zoom-in-95 duration-300 space-y-3">
			<div className="relative overflow-hidden rounded-4xl border border-border bg-surface/85 shadow-[0_20px_50px_rgba(0,0,0,0.45),0_10px_15px_rgba(0,0,0,0.2)] backdrop-blur-sm">
			</div>
			<div className="flex justify-center">
				<Button
					leftIcon={ArrowLeftIcon}
					variant="link"
					className="text-muted-foreground text-sm"
					onClick={onBack}
				>
					Retour
				</Button>
			</div>
		</div>
	);
}
