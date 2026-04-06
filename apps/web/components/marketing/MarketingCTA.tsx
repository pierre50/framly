"use client";

import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingCTAButton } from "./MarketingCTAButton";

export function MarketingCTA() {
	const { copy } = useLanguage();

	return (
		<MarketingSection variant="gradient" id="CTA" className="pt-0">
			<div className="max-w-6xl mx-auto relative">
				<div className="marketing-reveal relative overflow-hidden rounded-[3rem] border border-white/8 bg-panel/88 px-8 py-16 shadow-[0_40px_80px_-15px_rgba(0,0,0,0.55)] md:py-24">
					<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(255,255,255,0)_42%)]" />
					<div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

					<div className="max-w-3xl mx-auto text-center space-y-10 relative z-10">
						<div className="space-y-4">
							<MarketingTypography
								variant="sectionTitle"
								color="white"
								className="leading-[1.1]"
							>
								{copy.marketing.cta.titleStart} <br />
								<span className="text-primary">
									{copy.marketing.cta.titleHighlight}
								</span>
							</MarketingTypography>
							<MarketingTypography
								variant="body"
								color="mutedDark"
								className="max-w-xl mx-auto opacity-90"
							>
								{copy.marketing.cta.description}
							</MarketingTypography>
						</div>

						<div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
							<MarketingCTAButton />
						</div>

						<div className="flex items-center justify-center gap-6 md:gap-8 pt-4">
							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									{copy.marketing.cta.stats[0].value}
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									{copy.marketing.cta.stats[0].label}
								</MarketingTypography>
							</div>

							<div className="h-8 w-px bg-border" />

							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									{copy.marketing.cta.stats[1].value}
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									{copy.marketing.cta.stats[1].label}
								</MarketingTypography>
							</div>

							<div className="h-8 w-px bg-border" />

							<div className="flex flex-col items-center gap-1">
								<MarketingTypography variant="stat" color="white">
									{copy.marketing.cta.stats[2].value}
								</MarketingTypography>
								<MarketingTypography variant="overline" color="primary">
									{copy.marketing.cta.stats[2].label}
								</MarketingTypography>
							</div>
						</div>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
