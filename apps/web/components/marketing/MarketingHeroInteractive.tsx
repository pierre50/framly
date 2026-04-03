"use client";

import { useState } from "react";
import { AuthModal } from "@/components/auth/AuthModal";
import { MarketingHeroDevisView } from "./MarketingHeroDevisView";
import { MarketingHeroEstimationView } from "./MarketingHeroEstimationView";
import { MarketingHeroModeSelect } from "./MarketingHeroModeSelect";

type Mode = "select" | "estimation" | "devis";

export function MarketingHeroInteractive() {
	const [mode, setMode] = useState<Mode>("select");
	const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

	const preventStartAnalyze = async () => {
		setIsAuthModalOpen(true);
	};

	const handleBackToSelect = () => setMode("select");

	return (
		<>
			{mode === "select" && (
				<MarketingHeroModeSelect
					onSelectEstimation={() => setMode("estimation")}
					onSelectDevis={() => setMode("devis")}
				/>
			)}

			{mode === "estimation" && (
				<MarketingHeroEstimationView
					onBack={handleBackToSelect}
					preventStartAnalyze={preventStartAnalyze}
				/>
			)}

			{mode === "devis" && (
				<MarketingHeroDevisView
					onBack={handleBackToSelect}
					onSuccess={() => setIsAuthModalOpen(true)}
				/>
			)}

			<AuthModal
				open={isAuthModalOpen}
				initialSignupValues={undefined}
				defaultMode="signup"
				onOpenChange={setIsAuthModalOpen}
			/>
		</>
	);
}
