"use client";

import { BookOpen, Clapperboard, Sparkles, Sword, Wand2 } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

export function MarketingHeroInteractive() {
	const { copy } = useLanguage();
	const templateCards = [
		{
			title: copy.marketing.heroInteractive.cards[0].title,
			description: copy.marketing.heroInteractive.cards[0].description,
			icon: BookOpen,
		},
		{
			title: copy.marketing.heroInteractive.cards[1].title,
			description: copy.marketing.heroInteractive.cards[1].description,
			icon: Clapperboard,
		},
		{
			title: copy.marketing.heroInteractive.cards[2].title,
			description: copy.marketing.heroInteractive.cards[2].description,
			icon: Sword,
		},
	];
	const workflowSteps = copy.marketing.heroInteractive.workflowSteps;

	return (
		<div className="w-full max-w-5xl">
			<div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
				<div className="relative overflow-hidden rounded-[2.25rem] border border-white/10 bg-panel/78 p-6 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-8">
					<div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,0,122,0.16),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.05),transparent_38%)]" />
					<div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
					<div className="relative flex flex-wrap items-center gap-3">
						<Badge variant="primaryGlass" className="rounded-full border-white/12">
							{copy.marketing.heroInteractive.badges.studio}
						</Badge>
						<Badge variant="outline" className="rounded-full bg-surface/58">
							{copy.marketing.heroInteractive.badges.format}
						</Badge>
						<Badge variant="outline" className="rounded-full bg-surface/58">
							{copy.marketing.heroInteractive.badges.scenes}
						</Badge>
					</div>

					<div className="relative mt-6 space-y-4">
						<Typography variant="h3">
							{copy.marketing.heroInteractive.title}
						</Typography>
						<Typography color="muted" className="max-w-2xl">
							{copy.marketing.heroInteractive.description}
						</Typography>
					</div>

					<div className="relative mt-8 grid gap-3 sm:grid-cols-3">
						{templateCards.map((card) => {
							const Icon = card.icon;

							return (
								<div
									key={card.title}
									className="relative rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-5 transition-transform duration-300 hover:-translate-y-1.5 hover:border-primary/20 hover:bg-white/[0.06]"
								>
									<div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
										<Icon className="h-5 w-5" />
									</div>
									<div className="space-y-1.5">
										<Typography variant="p" className="font-semibold">
											{card.title}
										</Typography>
										<Typography variant="sm" color="muted">
											{card.description}
										</Typography>
									</div>
								</div>
							);
						})}
					</div>

					<div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
						<Link href="/login?mode=signup">
							<Button size="lg" rightIcon={Sparkles}>
								{copy.marketing.heroInteractive.primaryCta}
							</Button>
						</Link>
						<Link href="/pricing">
							<Button size="lg" variant="outline" rightIcon={Wand2}>
								{copy.marketing.heroInteractive.secondaryCta}
							</Button>
						</Link>
					</div>
				</div>

				<div className="relative overflow-hidden rounded-[2.25rem] border border-white/10 bg-black/34 p-6 text-white shadow-[0_28px_80px_-24px_rgba(0,0,0,0.82)] backdrop-blur-xl sm:p-8">
					<div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(41,245,255,0.14),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.05),transparent_42%)]" />
					<div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/16 to-transparent" />
					<div className="relative flex items-center justify-between">
						<Typography variant="p" className="font-semibold text-white">
							{copy.marketing.heroInteractive.previewTitle}
						</Typography>
						<div className="rounded-full border border-white/10 bg-surface/40 px-3 py-1 text-xs text-foreground/75">
							{copy.marketing.heroInteractive.previewBadge}
						</div>
					</div>

					<div className="relative mt-6 space-y-4">
						{workflowSteps.map((step, index) => (
							<div
								key={step.title}
								className="rounded-[1.25rem] border border-white/8 bg-white/[0.04] p-4 transition-transform duration-300 hover:translate-x-1 hover:border-brand-strong/24"
							>
								<div className="flex items-start gap-4">
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-[0_0_24px_rgba(255,0,122,0.24)]">
										{index + 1}
									</div>
									<div className="space-y-1">
										<Typography variant="p" className="font-semibold text-white">
											{step.title}
										</Typography>
										<Typography variant="sm" className="text-muted-foreground">
											{step.description}
										</Typography>
									</div>
								</div>
							</div>
						))}
					</div>

					<div className="relative mt-6 rounded-[1.5rem] border border-white/8 bg-white/[0.05] p-4 text-sm text-foreground/90">
						{copy.marketing.heroInteractive.callout}
					</div>
				</div>
			</div>
		</div>
	);
}
