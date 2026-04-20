"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingHeroTrailer } from "./MarketingHeroTrailer";
import { MarketingSection } from "./MarketingSection";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingHero() {
	const { copy } = useLanguage();
	const hero = copy.marketing.hero;

	return (
		<MarketingSection variant="hero" containerSize="7xl" className="pb-10 md:pb-16">
			<div className="relative">
				<div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-end xl:gap-10">
					<div className="max-w-4xl space-y-6 text-left md:space-y-7">
						<div className="marketing-chip marketing-reveal marketing-delay-1 inline-flex max-w-max items-center gap-3 rounded-full px-4 py-2 shadow-[0_22px_50px_-34px_rgba(0,0,0,0.78)]">
							<span className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_0_6px_hsl(var(--primary)/0.12)]" />
							<MarketingTypography variant="overline" color="white" className="text-white/68">
								{hero.eyebrow.label}
							</MarketingTypography>
							<span className="hidden text-white/24 md:inline">|</span>
							<MarketingTypography variant="overline" className="text-brand-strong">
								{hero.eyebrow.accent}
							</MarketingTypography>
						</div>

						<div className="marketing-reveal marketing-delay-2 space-y-5">
							<MarketingTypography variant="hero" className="max-w-4xl text-balance">
								{hero.titleStart} <span className="text-primary">{hero.titleHighlight}</span>
							</MarketingTypography>

							<MarketingTypography
								variant="body"
								className="max-w-2xl text-white/72 md:max-w-xl"
							>
								{hero.description}
							</MarketingTypography>
						</div>

						<div className="marketing-reveal marketing-delay-3 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
							<Link href="/login?mode=signup">
								<Button size="lg" className="h-[3.25rem] rounded-full px-7 text-base font-semibold" rightIcon={Sparkles}>
									{copy.marketing.heroInteractive.primaryCta}
								</Button>
							</Link>
							<Link href="/pricing">
								<Button
									size="lg"
									variant="outline"
									className="h-[3.25rem] rounded-full border-white/14 bg-white/[0.02] px-7 text-base text-white hover:bg-white/[0.06] hover:text-white"
									rightIcon={ArrowUpRight}
								>
									{copy.marketing.heroInteractive.secondaryCta}
								</Button>
							</Link>
						</div>

						<div className="marketing-reveal marketing-delay-4 flex flex-wrap gap-3 pt-1">
							{hero.microStats.map((item) => (
								<div
									key={item.label}
									className="marketing-panel-matte rounded-[1.15rem] px-4 py-3"
								>
									<MarketingTypography variant="stat" color="white" className="text-base normal-case">
										{item.value}
									</MarketingTypography>
									<MarketingTypography variant="overline" color="white" className="mt-1 block text-white/46">
										{item.label}
									</MarketingTypography>
								</div>
							))}
						</div>
					</div>

					<MarketingHeroTrailer />
				</div>
			</div>
		</MarketingSection>
	);
}
