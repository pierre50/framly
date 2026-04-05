import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { MarketingCTAButton } from "./MarketingCTAButton";

export function MarketingCTA() {
	return (
		<MarketingSection variant="gradient" id="CTA" className="pt-0">
			<div className="max-w-6xl mx-auto relative">
				{/* La Card CTA Magnétique */}
				<div className="relative overflow-hidden rounded-[3rem] border border-border bg-panel px-8 py-16 shadow-[0_40px_80px_-15px_rgba(0,0,0,0.55)] md:py-24">
					{/* Effets de lumière internes */}
					<div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[500px] h-[500px] bg-primary/20 blur-[120px] rounded-full" />
					<div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[400px] h-[400px] bg-brand-strong/14 blur-[100px] rounded-full" />

					{/* Contenu */}
					<div className="max-w-3xl mx-auto text-center space-y-10 relative z-10">
						<div className="space-y-4">
							<MarketingTypography
								variant="sectionTitle"
								color="white"
								className="leading-[1.1]"
							>
								Passez de l'idée au rendu <br />
								<span className="text-primary">sans monter un workflow à la main.</span>
							</MarketingTypography>
							<MarketingTypography
								variant="body"
								color="mutedDark"
								className="max-w-xl mx-auto opacity-90"
							>
								Framly vous aide à produire plus vite des vidéos courtes
								structurées, avec un vrai suivi de progression jusqu'au MP4 final.
							</MarketingTypography>
						</div>

						<div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
							<MarketingCTAButton />
						</div>

						{/* Badges de Réassurance - Wording Honnête & Pro */}
						<div className="flex items-center justify-center gap-6 md:gap-8 pt-4">
							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									3 Offertes
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									Générations Test
								</MarketingTypography>
							</div>

							<div className="h-8 w-px bg-border" />

							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									Studio Complet
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									Scènes, Audio, Vidéo
								</MarketingTypography>
							</div>

							<div className="h-8 w-px bg-border" />

							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									Sans CB
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									Pour Découvrir
								</MarketingTypography>
							</div>
						</div>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
