import { BarChart3, Check, Search, TrendingUp } from "lucide-react";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { IconBox } from "@/components/ui/IconBox";

export function MarketingFeatures() {
	return (
		<MarketingSection variant="slate" id="features">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-16 space-y-4">
					<MarketingTypography variant="sectionTitle">
						Ce que vous allez obtenir
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						Une vision claire sur vos devis pour éviter les pièges et maîtriser
						votre budget travaux.
					</MarketingTypography>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
					{/* Carte 1 : Audit */}
					<div className="group p-8 rounded-[2rem] bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
						<IconBox
							icon={Search}
							size="xl"
							className="mb-6 bg-blue-50 text-blue-600 ring-4 ring-blue-50/50"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							Audit de Fiabilité
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							className="text-slate-600 mb-8 text-base"
						>
							Vérification instantanée de l'artisan auprès des registres
							officiels.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"Artisan en liquidation ?",
								"Assurance décennale valide ?",
								"Label RGE à jour ?",
								"SIREN et statut vérifiés",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-slate-700"
								>
									<div className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
										<Check size={12} className="text-blue-600 stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					{/* Carte 2 : Estimation */}
					<div className="group p-8 rounded-[2rem] bg-secondary text-white shadow-2xl shadow-blue-900/20 md:-translate-y-4 relative overflow-hidden">
						<div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[60px] -mr-16 -mt-16" />
						<IconBox
							icon={BarChart3}
							size="xl"
							className="mb-6 bg-primary text-white ring-4 ring-primary/20"
						/>
						<MarketingTypography
							variant="cardTitle"
							color="white"
							className="mb-3"
						>
							Estimation Financière
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="mutedDark"
							className="mb-8 text-base"
						>
							Détection des surcoûts et estimation technique avant de signer.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"Prix anormaux détectés",
								"Postes manquants identifiés",
								"Scénarios de risque",
								"Fourchettes d'estimation",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-slate-200"
								>
									<div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
										<Check size={12} className="text-white stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					{/* Carte 3 : Comparaison */}
					<div className="group p-8 rounded-[2rem] bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
						<IconBox
							icon={TrendingUp}
							size="xl"
							className="mb-6 bg-emerald-50 text-emerald-600 ring-4 ring-emerald-50/50"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							Lequel choisir ?
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="muted"
							className="mb-8 text-base"
						>
							Comparaison objective de vos devis avec recommandation d'expert.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"Comparaison poste par poste",
								"Alertes critiques identifiées",
								"Score de conformité",
								"Verdict de l'IA",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-slate-700"
								>
									<div className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center">
										<Check size={12} className="text-emerald-600 stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
