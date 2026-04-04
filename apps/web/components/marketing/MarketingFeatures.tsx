import { Check, Clapperboard, Mic2, Sparkles } from "lucide-react";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { IconBox } from "@/components/ui/IconBox";

export function MarketingFeatures() {
	return (
		<MarketingSection variant="slate" id="features">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-16 space-y-4">
					<MarketingTypography variant="sectionTitle">
						Ce que Framly produit pour vous
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						Le studio ne se contente pas de generer un visuel. Il construit un
						vrai pipeline de creation, scene par scene.
					</MarketingTypography>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
					<div className="group rounded-[2rem] border border-border bg-surface/85 p-8 shadow-[0_22px_50px_-30px_rgba(0,0,0,0.75)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/30">
						<IconBox
							icon={Sparkles}
							size="xl"
							className="mb-6 bg-brand-soft text-primary ring-4 ring-primary/10"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							Structure narrative
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							className="mb-8 text-base"
							color="muted"
						>
							Le prompt devient un scenario exploitable avec plusieurs scenes,
							des durees et une narration pensee pour le format court.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"3 a 7 scenes structurees",
								"Prompts visuels par scene",
								"Voix off preparee automatiquement",
								"Format adapte au vertical",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft">
										<Check size={12} className="text-primary stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					<div className="group relative overflow-hidden rounded-[2rem] border border-primary/20 bg-panel text-white shadow-[0_28px_64px_-24px_rgba(0,0,0,0.8)] md:-translate-y-4 p-8">
						<div className="absolute top-0 right-0 h-32 w-32 -mr-16 -mt-16 bg-primary/20 blur-[60px]" />
						<div className="absolute bottom-0 left-0 h-32 w-32 -mb-16 -ml-16 bg-brand-strong/15 blur-[70px]" />
						<IconBox
							icon={Mic2}
							size="xl"
							className="mb-6 bg-primary text-primary-foreground ring-4 ring-primary/15"
						/>
						<MarketingTypography
							variant="cardTitle"
							color="white"
							className="mb-3"
						>
							Generation multimedia
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="mutedDark"
							className="mb-8 text-base"
						>
							Framly enchaine la voix, les images puis les clips video pour
							aboutir a une sortie exploitable.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"Voix off par scene",
								"Images cohérentes avec le style",
								"Clips video generes automatiquement",
								"Assemblage final en MP4",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
										<Check size={12} className="text-primary-foreground stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					<div className="group rounded-[2rem] border border-border bg-surface/85 p-8 shadow-[0_22px_50px_-30px_rgba(0,0,0,0.75)] transition-all duration-300 hover:-translate-y-1 hover:border-brand-strong/30">
						<IconBox
							icon={Clapperboard}
							size="xl"
							className="mb-6 bg-info-soft text-info ring-4 ring-info/10"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							Controle creatif
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="muted"
							className="mb-8 text-base"
						>
							Vous gardez la main sur les scenes avant le rendu et suivez chaque
							phase depuis votre espace.
						</MarketingTypography>
						<ul className="space-y-3">
							{[
								"Choix du template visuel",
								"Personnage central optionnel",
								"Edition et regeneration de scenes",
								"Suivi de progression pas a pas",
							].map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-info-soft">
										<Check size={12} className="text-info stroke-[3]" />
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
