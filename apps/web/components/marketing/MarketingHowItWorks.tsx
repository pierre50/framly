"use client";

import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { Badge } from "@/components/ui/Badge";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

export function MarketingHowItWorks() {
	const { copy } = useLanguage();

	return (
		<MarketingSection variant="gradient" id="how-it-works" className="py-32">
			<div className="max-w-7xl mx-auto space-y-32">
				{(() => {
					const step = copy.marketing.howItWorks.steps[0];
					return (
				<div className="grid grid-cols-1 gap-16 items-center lg:grid-cols-2">
					<div className="marketing-reveal marketing-delay-1 space-y-8">
						<div className="space-y-6">
							<div className="relative z-10 space-y-4">
								<Badge
									size="lg"
									variant="primaryGlass"
									className="rounded-full"
								>
									{step.badge}
								</Badge>
								<MarketingTypography variant="sectionTitle">
									{step.title} <br /> {step.titleHighlight}
								</MarketingTypography>
							</div>
						</div>
						<MarketingTypography variant="body">
							{step.description}
						</MarketingTypography>

						<div className="flex items-start gap-4 rounded-2xl border border-border bg-surface/70 p-5">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary font-bold shadow-sm">
								1
							</div>
							<Typography color="muted" variant="sm" italic>
								&ldquo;{step.quote}&rdquo;
							</Typography>
						</div>
					</div>

					<div className="marketing-reveal marketing-delay-2 relative group">
						<div className="marketing-beam relative overflow-hidden rounded-[2rem] border border-border bg-surface/80 p-8 shadow-[0_20px_48px_-28px_rgba(0,0,0,0.7)]">
							<div className="space-y-3">
								<Typography variant="p" bold>
									{step.cardTitle}
								</Typography>
								<div className="rounded-2xl border border-border bg-panel/70 p-5 text-sm leading-relaxed text-muted-foreground">
									&ldquo;{step.cardBody}&rdquo;
								</div>
							</div>
						</div>
					</div>
				</div>
					);
				})()}

				{(() => {
					const step = copy.marketing.howItWorks.steps[1];
					return (
				<div className="grid grid-cols-1 gap-16 items-center lg:grid-cols-2">
					<div className="marketing-reveal marketing-delay-1 space-y-8 lg:order-2">
						<div className="relative z-10 space-y-4">
							<Badge variant="successGlass" size="lg" className="rounded-full">
								{step.badge}
							</Badge>
							<MarketingTypography variant="sectionTitle">
								{step.title} <br /> {step.titleHighlight}
							</MarketingTypography>
						</div>
						<MarketingTypography variant="body">
							{step.description}
						</MarketingTypography>
					</div>

					<div className="marketing-reveal marketing-delay-2 relative group lg:order-1">
						<div className="relative overflow-hidden rounded-[2rem] border border-border bg-panel p-8 text-white shadow-[0_24px_52px_-24px_rgba(0,0,0,0.8)]">
							<div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand-strong/60 to-transparent" />
							<div className="space-y-4">
								<Typography variant="p" bold className="text-white">
									{step.cardTitle}
								</Typography>
								<div className="space-y-3">
									{step.cardItems.map((item, index) => (
										<div
											key={item}
											className="flex items-center gap-3 rounded-2xl border border-border bg-surface/30 p-4"
										>
											<div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
												{index + 1}
											</div>
											<Typography variant="sm" className="text-foreground/90">
												{item}
											</Typography>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
					);
				})()}

				{(() => {
					const step = copy.marketing.howItWorks.steps[2];
					return (
				<div className="grid grid-cols-1 gap-16 items-center lg:grid-cols-2">
					<div className="marketing-reveal marketing-delay-1 space-y-8">
						<div className="relative z-10 space-y-4">
							<Badge size="lg" variant="primaryGlass" className="rounded-full">
								{step.badge}
							</Badge>
							<MarketingTypography variant="sectionTitle">
								{step.title} <br /> {step.titleHighlight}
							</MarketingTypography>
						</div>
						<MarketingTypography variant="body">
							{step.description}
						</MarketingTypography>
					</div>

					<div className="marketing-reveal marketing-delay-2 relative group">
						<div className="rounded-[2rem] border border-border bg-surface/80 p-8 shadow-[0_20px_48px_-28px_rgba(0,0,0,0.7)]">
							<div className="space-y-3">
								<Typography variant="p" bold>
									{step.cardTitle}
								</Typography>
								<div className="grid grid-cols-2 gap-3">
									{step.cardItems.map((item) => (
										<div
											key={item}
											className="rounded-xl border border-border bg-panel/55 px-4 py-3 text-sm font-medium text-foreground/85"
										>
											{item}
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
					);
				})()}
			</div>
		</MarketingSection>
	);
}
