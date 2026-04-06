import type { Metadata } from "next";
import { MarketingPricing } from "@/components/marketing/MarketingPricing";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";

export const metadata: Metadata = {
	title: "Tarifs | Framly",
	description:
		"Découvrez les offres Framly pour créer plus de vidéos courtes avec l'IA.",
	alternates: {
		canonical: "https://www.framly.fr/pricing",
	},
};

const FAQ = [
	{
		q: "Que comprend l'offre gratuite ?",
		a: "Vous pouvez tester Framly avec 1 video test offerte, soit 5 credits inclus pour decouvrir le workflow sans carte bancaire.",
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
		a: "Le plan Pro correspond surtout a un accompagnement pour les equipes ou les usages reguliers. Le parcours principal reste l'achat de credits.",
	},
];

export default function PricingPage() {
	return (
		<MarketingSection variant="hero" id="pricing">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-20 space-y-6">
					<MarketingTypography variant="hero">
						Choisissez le rythme <br className="md:hidden" />
						<span className="text-primary">de votre studio vidéo.</span>
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						Commencez avec 1 video test offerte, puis rechargez en credits
						selon votre rythme de production.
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
						Pas de carte bancaire requise pour l&apos;offre gratuite.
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
