import type { Metadata } from "next";
import { MarketingPricingPageContent } from "@/components/marketing/MarketingPricingPageContent";

export const metadata: Metadata = {
	title: "Tarifs | Framly",
	description:
		"Découvrez les offres Framly pour créer plus de vidéos courtes avec l'IA.",
	alternates: {
		canonical: "https://www.framly.fr/pricing",
	},
};

export default function PricingPage() {
	return <MarketingPricingPageContent />;
}
