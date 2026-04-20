import { MarketingCTA } from "@/components/marketing/MarketingCTA";
import { MarketingFeatures } from "@/components/marketing/MarketingFeatures";
import { MarketingFormatGallery } from "@/components/marketing/MarketingFormatGallery";
import { MarketingHero } from "@/components/marketing/MarketingHero";
import { MarketingHowItWorks } from "@/components/marketing/MarketingHowItWorks";
import { MarketingTrustBar } from "@/components/marketing/MarketingTrustBar";

export const metadata = {
	title: "Framly | Transformez un prompt en vidéo courte",
	description:
		"Le studio vidéo pour créateurs et influenceurs: transformez une idée en reels, shorts et vidéos verticales prêtes à publier.",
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
			"Un studio pensé pour la creator economy: hooks, scènes, voix, clips et rendu final dans un workflow vertical prêt à publier.",
		url: "https://www.framly.fr",
		siteName: "Framly",
		locale: "fr_FR",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: "Framly | Transformez un prompt en vidéo courte",
		description:
			"Le studio vidéo pour créateurs: reels, shorts et workflow vertical prêt à publier.",
	},
};

export default function MarketingPage() {
	return (
		<div className="relative flex w-full flex-col overflow-hidden scroll-mt-30">
			<div className="marketing-surface-hero relative">
				<MarketingHero />
				<MarketingTrustBar />
			</div>

			<div className="marketing-surface-gallery-light relative">
				<MarketingFormatGallery />
			</div>

			<div className="marketing-surface-editorial-light relative">
				<MarketingFeatures />
			</div>

			<div className="marketing-surface-studio relative">
				<MarketingHowItWorks />
			</div>

			<div className="marketing-surface-cta relative">
				<MarketingCTA />
			</div>
		</div>
	);
}
