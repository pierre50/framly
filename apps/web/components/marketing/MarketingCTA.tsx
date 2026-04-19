"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingSection } from "./MarketingSection";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingCTA() {
	const { copy } = useLanguage();
	const cta = copy.marketing.cta;

	return (
		<MarketingSection variant="gradient" id="CTA" className="pt-0 pb-24">
			<div className="marketing-panel-ink relative overflow-hidden rounded-[2.5rem] px-6 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
				<div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.12),transparent_30%),radial-gradient(circle_at_bottom_right,hsl(var(--brand-strong)/0.08),transparent_26%)]" />
				<div className="marketing-accent-line absolute inset-x-10 top-0 h-px" />

				<div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
					<div className="space-y-5">
						<MarketingTypography variant="sectionTitle" color="white" className="text-balance leading-[1.02]">
							{cta.titleStart}{" "}
							<span className="text-primary">{cta.titleHighlight}</span>
						</MarketingTypography>
						<MarketingTypography variant="body" color="mutedDark" className="max-w-xl text-base sm:text-lg">
							{cta.description}
						</MarketingTypography>
					</div>

					<div className="space-y-6">
						<div className="grid gap-3 sm:grid-cols-3">
							{cta.stats.map((stat) => (
								<div
									key={stat.label}
									className="marketing-card-soft rounded-[1.5rem] px-4 py-5"
								>
									<MarketingTypography variant="stat" color="white" className="text-2xl md:text-3xl">
										{stat.value}
									</MarketingTypography>
									<MarketingTypography variant="overline" color="primary" className="mt-2 block">
										{stat.label}
									</MarketingTypography>
								</div>
							))}
						</div>

						<div className="flex flex-col gap-3 sm:flex-row">
							<Link href="/login?mode=signup">
								<Button size="lg" className="h-14 rounded-full px-8 text-base font-semibold" rightIcon={Sparkles}>
									{cta.primaryCta}
								</Button>
							</Link>
							<Link href="/pricing">
								<Button
									size="lg"
									variant="outline"
									className="h-14 rounded-full border-white/12 bg-white/[0.02] px-8 text-base text-white hover:bg-white/[0.06] hover:text-white"
									rightIcon={ArrowUpRight}
								>
									{cta.secondaryCta}
								</Button>
							</Link>
						</div>

						<MarketingTypography variant="body" color="white" className="text-sm text-white/54">
							{cta.footnote}
						</MarketingTypography>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
