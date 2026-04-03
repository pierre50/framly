import { MarketingCTA } from "@/components/marketing/MarketingCTA";
import { MarketingFeatures } from "@/components/marketing/MarketingFeatures";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { MarketingHowItWorks } from "@/components/marketing/MarketingHowItWorks";
import { MarketingTrustBar } from "@/components/marketing/MarketingTrustBar";

export const metadata = {
	title: "Framly | Analysez et comparez vos devis travaux avec l'IA",
	description:
		"Analysez vos devis de rénovation, vérifiez la fiabilité de vos artisans (SIREN, RGE, assurance décennale) et estimez le coût de vos travaux grâce à l'IA. Gratuit, sans carte bancaire.",
	keywords: [
		"analyser devis travaux",
		"estimation rénovation",
		"comparer devis artisan",
		"vérifier artisan SIREN",
		"estimation coût travaux",
		"devis rénovation maison",
		"vérification RGE",
		"assurance décennale artisan",
	],
	alternates: {
		canonical: "https://www.framly.fr",
	},
	openGraph: {
		title: "Framly | Analysez vos devis travaux avec l'IA",
		description:
			"Vérifiez la fiabilité de vos artisans et estimez le coût de vos travaux en quelques secondes.",
		url: "https://www.framly.fr",
		siteName: "Framly",
		locale: "fr_FR",
		type: "website",
	},
};

export default function MarketingPage() {
	return (
		<div className="flex flex-col w-full scroll-mt-30">
			{/* Hero + Chat */}
			<MarketingHero />
			<MarketingTrustBar />
			{/* Features */}
			<MarketingFeatures />
			{/* How it works */}
			<MarketingHowItWorks />
			{/* CTA final */}
			<MarketingCTA />
		</div>
	);
}
