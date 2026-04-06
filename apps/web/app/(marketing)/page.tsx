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
		<div className="relative flex w-full flex-col overflow-hidden scroll-mt-30">
			<div className="relative">
				<MarketingHero />
				<MarketingTrustBar />
			</div>

			<div className="relative bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0%,rgba(255,255,255,0.015)_100%)]">
				<MarketingFeatures />
			</div>

			<div className="relative bg-[linear-gradient(180deg,rgba(255,255,255,0.012)_0%,rgba(255,255,255,0.022)_22%,rgba(255,255,255,0.01)_100%)]">
				<MarketingHowItWorks />
			</div>

			<div className="relative bg-[radial-gradient(circle_at_center,rgba(255,0,122,0.08)_0%,rgba(255,0,122,0)_52%)]">
				<MarketingCTA />
			</div>
		</div>
	);
}
