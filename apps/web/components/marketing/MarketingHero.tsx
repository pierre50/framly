import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { MarketingHeroInteractive } from "./MarketingHeroInteractive";

export function MarketingHero() {
	return (
		<MarketingSection variant="hero">
			<div className="flex flex-col items-center text-center gap-12">
				<div className="max-w-3xl space-y-6 animate-in fade-in slide-in-from-top-4 duration-700">
					<MarketingTypography variant="hero">
						Maîtrisez le budget
						<br />
						<span className="text-primary">de vos travaux.</span>
					</MarketingTypography>

					<MarketingTypography variant="body" className="md:text-xl">
						Estimez votre projet ou analysez vos devis en quelques secondes.
					</MarketingTypography>
				</div>

				<MarketingHeroInteractive />
			</div>
		</MarketingSection>
	);
}
