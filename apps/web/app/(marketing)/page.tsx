import { MarketingCTA } from "@/components/marketing/MarketingCTA";
import { MarketingFeatures } from "@/components/marketing/MarketingFeatures";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { MarketingHowItWorks } from "@/components/marketing/MarketingHowItWorks";
import { MarketingTrustBar } from "@/components/marketing/MarketingTrustBar";

export const metadata = {
	title: "Framly | Transformez un prompt en vidéo courte",
	description:
		"Décrivez une idée, choisissez un style, et Framly génère vos scènes, votre voix off, vos images et votre vidéo finale en quelques minutes.",
	keywords: [
		"generateur video ia",
		"video courte ia",
		"tiktok shorts ia",
		"prompt vers video",
		"voix off ia",
		"scenes automatiques",
		"studio video ia",
		"generation video verticale",
	],
	alternates: {
		canonical: "https://www.framly.fr",
	},
	openGraph: {
		title: "Framly | Transformez un prompt en vidéo courte",
		description:
			"Un prompt, un style, quelques clics: Framly génère les scènes, l'audio, les images, les clips et l'assemblage final.",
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
