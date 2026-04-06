"use client";

import { MarketingSection } from "@/components/marketing/MarketingSection";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingTrustBar() {
	const { copy } = useLanguage();

	return (
		<MarketingSection variant="slate" className="py-14">
			<div className="flex flex-col items-center gap-8">
				<MarketingTypography
					variant="body"
					color="muted"
					className="marketing-reveal text-sm"
				>
					{copy.marketing.trustBar.description}
				</MarketingTypography>

				<div className="flex flex-wrap justify-center gap-3 md:gap-4">
					{copy.marketing.trustBar.items.map((item, index) => (
						<div
							key={item}
							className="marketing-reveal marketing-float rounded-full border border-border bg-surface/75 px-5 py-3 text-sm font-semibold text-foreground/85 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.75)]"
							style={{ animationDelay: `${index * 0.14}s, ${index * 0.7}s` }}
						>
							{item}
						</div>
					))}
				</div>
			</div>
		</MarketingSection>
	);
}
