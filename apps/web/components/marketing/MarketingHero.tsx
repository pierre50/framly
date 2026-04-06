"use client";

import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingHeroInteractive } from "./MarketingHeroInteractive";

export function MarketingHero() {
	const { copy } = useLanguage();
	const highlights = [
		copy.marketing.trustBar.items[0],
		copy.marketing.trustBar.items[1],
		copy.marketing.trustBar.items[2],
	];

	return (
		<MarketingSection variant="hero">
			<div className="flex flex-col items-center gap-12 text-center">
				<div className="marketing-reveal marketing-delay-1 inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-border/70 bg-surface/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-foreground/75 shadow-[0_18px_40px_-30px_rgba(0,0,0,0.8)] backdrop-blur-sm">
					<span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_0_6px_rgba(255,0,122,0.16)]" />
					{copy.marketing.hero.eyebrow.label}
					<span className="hidden text-foreground/40 md:inline">|</span>
					<span className="text-brand-strong">
						{copy.marketing.hero.eyebrow.accent}
					</span>
				</div>

				<div className="marketing-reveal marketing-delay-2 max-w-3xl space-y-6">
					<MarketingTypography variant="hero">
						{copy.marketing.hero.titleStart}
						<br />
						<span className="text-primary">
							{copy.marketing.hero.titleHighlight}
						</span>
					</MarketingTypography>

					<MarketingTypography variant="body" className="md:text-xl">
						{copy.marketing.hero.description}
					</MarketingTypography>
				</div>

				<div className="marketing-reveal marketing-delay-3 flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground">
					{highlights.map((item, index) => (
						<div
							key={item}
							className="rounded-full border border-border/70 bg-surface/65 px-4 py-2 shadow-[0_18px_40px_-30px_rgba(0,0,0,0.8)] backdrop-blur-sm"
						>
							<span className="font-semibold text-foreground/90">0{index + 1}.</span>{" "}
							{item}
						</div>
					))}
				</div>

				<div className="marketing-reveal marketing-delay-4 w-full">
					<MarketingHeroInteractive />
				</div>
			</div>
		</MarketingSection>
	);
}
