import type { Metadata } from "next";
import { MarketingPricing } from "@/components/marketing/MarketingPricing";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";

export const metadata: Metadata = {
	title: "Tarifs | Framly",
	description:
		"Découvrez nos offres gratuites et premium pour analyser vos devis de travaux avec l'IA.",
	alternates: {
		canonical: "https://www.framly.fr/pricing",
	},
};

const FAQ = [
	{
		q: "Combien d'analyses sont incluses gratuitement ?",
		a: "3 analyses complètes, sans carte bancaire requise. Elles n'expirent pas — vous les utilisez quand vous voulez.",
	},
	{
		q: "Puis-je annuler mon abonnement Pro ?",
		a: "Oui, à tout moment depuis votre espace client. Aucun engagement de durée, aucune pénalité.",
	},
	{
		q: "Mes devis sont-ils confidentiels ?",
		a: "Vos documents sont chiffrés et utilisés uniquement pour générer votre analyse. Ils ne sont jamais partagés ni utilisés pour entraîner des modèles.",
	},
	{
		q: "La comparaison automatique est-elle disponible sur le plan gratuit ?",
		a: "Oui. Dès que vous avez analysé 2 devis ou plus, la comparaison se génère automatiquement, même sur le plan Découverte.",
	},
];

export default function PricingPage() {
	return (
		<MarketingSection variant="hero" id="pricing">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-20 space-y-6">
					<MarketingTypography variant="hero">
						Prêt à lancer <br className="md:hidden" />
						<span className="text-primary">vos travaux ?</span>
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						Analysez vos premiers devis gratuitement. Passez au niveau supérieur
						pour une expertise illimitée et une sécurité totale.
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
						Pas de carte bancaire requise pour le plan gratuit.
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
