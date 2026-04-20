import type { Metadata } from "next";
import { MarketingPricingPageContent } from "@/components/marketing/MarketingPricingPageContent";

export const metadata: Metadata = {
	title: "Tarifs | Framly",
	description:
		"Découvrez les offres Framly pour produire plus de vidéos courtes avec un studio pensé pour les créateurs.",
	alternates: {
		canonical: "https://www.framly.fr/pricing",
	},
	openGraph: {
		title: "Tarifs | Framly",
		description:
			"Crédits, vidéo test offerte et packs pour produire plus de contenus verticaux avec Framly.",
		url: "https://www.framly.fr/pricing",
	},
};

export default function PricingPage() {
	return <MarketingPricingPageContent />;
}
