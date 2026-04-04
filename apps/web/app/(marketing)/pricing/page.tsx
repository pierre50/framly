import type { Metadata } from "next";
import { MarketingPricing } from "@/components/marketing/MarketingPricing";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";

export const metadata: Metadata = {
	title: "Tarifs | Framly",
	description:
		"Decouvrez les offres Framly pour creer plus de videos courtes avec l'IA.",
	alternates: {
		canonical: "https://www.framly.fr/pricing",
	},
};

const FAQ = [
	{
		q: "Que comprend l'offre gratuite ?",
		a: "Vous pouvez tester Framly avec 3 generations incluses pour explorer le workflow, sans carte bancaire.",
	},
	{
		q: "Puis-je annuler mon abonnement Pro ?",
		a: "Oui, a tout moment depuis votre espace client. Aucun engagement de duree, aucune penalite.",
	},
	{
		q: "Mes projets sont-ils confidentiels ?",
		a: "Vos prompts et vos generations sont utilises pour produire votre video dans votre espace. Ils ne sont pas exposes publiquement par defaut.",
	},
	{
		q: "Le plan Pro sert a quoi ?",
		a: "Le plan Pro debloque un usage intensif du studio avec davantage de generations et un cadre plus adapte a une utilisation reguliere.",
	},
];

export default function PricingPage() {
	return (
		<MarketingSection variant="hero" id="pricing">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-20 space-y-6">
					<MarketingTypography variant="hero">
						Choisissez le rythme <br className="md:hidden" />
						<span className="text-primary">de votre studio video.</span>
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						Commencez gratuitement pour tester le pipeline complet, puis passez
						au plan Pro pour creer sans friction.
					</MarketingTypography>
				</div>

				<div className="max-w-4xl mx-auto mb-32">
					<MarketingPricing />
				</div>

				<div className="max-w-3xl mx-auto pb-20">
					<div className="text-center mb-12 space-y-3">
						<MarketingTypography
							variant="sectionTitle"
							className="text-3xl md:text-4xl"
						>
							Questions fréquentes
						</MarketingTypography>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{FAQ.map((faq) => (
							<div
								key={faq.q}
								className="space-y-3 p-6 rounded-3xl bg-white border border-slate-100 shadow-sm"
							>
								<MarketingTypography variant="cardTitle" className="text-lg">
									{faq.q}
								</MarketingTypography>
								<MarketingTypography
									variant="body"
									color="muted"
									className="text-sm leading-relaxed"
								>
									{faq.a}
								</MarketingTypography>
							</div>
						))}
					</div>
				</div>

				<div className="mt-8 text-center space-y-2 pb-8">
					<MarketingTypography
						variant="body"
						color="muted"
						className="text-sm italic"
					>
						Pas de carte bancaire requise pour l'offre gratuite.
					</MarketingTypography>
					<MarketingTypography
						variant="body"
						color="muted"
						className="text-sm italic"
					>
						Propulsé par Stripe • 100% Sécurisé
					</MarketingTypography>
				</div>
			</div>
		</MarketingSection>
	);
}
