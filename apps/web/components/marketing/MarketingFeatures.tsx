"use client";

import { Check, Clapperboard, Mic2, Sparkles } from "lucide-react";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { IconBox } from "@/components/ui/IconBox";
import { useLanguage } from "@/context/LanguageContext";

export function MarketingFeatures() {
	const { copy } = useLanguage();

	return (
		<MarketingSection variant="slate" id="features">
			<div className="max-w-6xl mx-auto">
				<div className="text-center mb-16 space-y-4">
					<MarketingTypography variant="sectionTitle">
						{copy.marketing.features.title}
					</MarketingTypography>
					<MarketingTypography variant="body" className="max-w-2xl mx-auto">
						{copy.marketing.features.description}
					</MarketingTypography>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
					<div className="marketing-reveal marketing-delay-1 group rounded-[2rem] border border-white/8 bg-white/[0.03] p-8 shadow-[0_22px_50px_-30px_rgba(0,0,0,0.75)] transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30">
						<IconBox
							icon={Sparkles}
							size="xl"
							className="mb-6 bg-brand-soft text-primary ring-4 ring-primary/10"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							{copy.marketing.features.cards[0].title}
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							className="mb-8 text-base"
							color="muted"
						>
							{copy.marketing.features.cards[0].description}
						</MarketingTypography>
						<ul className="space-y-3">
							{copy.marketing.features.cards[0].items.map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft">
										<Check size={12} className="text-primary stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					<div className="marketing-reveal marketing-delay-2 group relative overflow-hidden rounded-[2rem] border border-primary/24 bg-panel/88 p-8 text-white shadow-[0_28px_64px_-24px_rgba(0,0,0,0.8)] md:-translate-y-4">
						<div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent" />
						<IconBox
							icon={Mic2}
							size="xl"
							className="mb-6 bg-primary text-primary-foreground ring-4 ring-primary/15"
						/>
						<MarketingTypography
							variant="cardTitle"
							color="white"
							className="mb-3"
						>
							{copy.marketing.features.cards[1].title}
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="mutedDark"
							className="mb-8 text-base"
						>
							{copy.marketing.features.cards[1].description}
						</MarketingTypography>
						<ul className="space-y-3">
							{copy.marketing.features.cards[1].items.map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
										<Check size={12} className="text-primary-foreground stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>

					<div className="marketing-reveal marketing-delay-3 group rounded-[2rem] border border-white/8 bg-white/[0.03] p-8 shadow-[0_22px_50px_-30px_rgba(0,0,0,0.75)] transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-strong/30">
						<IconBox
							icon={Clapperboard}
							size="xl"
							className="mb-6 bg-info-soft text-info ring-4 ring-info/10"
						/>
						<MarketingTypography variant="cardTitle" className="mb-3">
							{copy.marketing.features.cards[2].title}
						</MarketingTypography>
						<MarketingTypography
							variant="body"
							color="muted"
							className="mb-8 text-base"
						>
							{copy.marketing.features.cards[2].description}
						</MarketingTypography>
						<ul className="space-y-3">
							{copy.marketing.features.cards[2].items.map((item) => (
								<li
									key={item}
									className="flex items-center gap-3 text-sm font-semibold text-foreground/85"
								>
									<div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-info-soft">
										<Check size={12} className="text-info stroke-[3]" />
									</div>
									{item}
								</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
