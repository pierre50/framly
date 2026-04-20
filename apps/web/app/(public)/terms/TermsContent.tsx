"use client";

import {
	getCreditPacks,
	getFreePlan,
	getSubscriptionPlans,
	VIDEO_PROJECT_CREDIT_COST,
} from "@framly/shared";
import { AlertTriangle, CreditCard, Zap } from "lucide-react";
import { CreditPackCard } from "@/components/pricing/CreditPackCard";
import { SubscriptionPlanCard } from "@/components/pricing/SubscriptionPlanCard";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingPublicPageShell } from "@/components/marketing/MarketingPublicPageShell";

export function TermsContent() {
	const { copy, language } = useLanguage();
	const termsCopy = copy.public.terms;
	const freePlan = getFreePlan(language);
	const subscriptionPlans = getSubscriptionPlans(language);
	const creditPacks = getCreditPacks(language);
	const proPlan = subscriptionPlans[0];
	const creatorPack =
		creditPacks.find((pack) => pack.highlight) ?? creditPacks[0];

	return (
		<MarketingPublicPageShell
			title={termsCopy.title}
			description={`${termsCopy.lastUpdateLabel} ${termsCopy.lastUpdate}`}
			containerSize="7xl"
			className="pb-12 md:pb-16"
		>
			<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<Zap className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{termsCopy.pillars.service.title}
							</Typography>
							<Typography variant="p" color="muted">
								{termsCopy.pillars.service.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<CreditCard className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{termsCopy.pillars.payment.title}
							</Typography>
							<Typography variant="p" color="muted">
								{termsCopy.pillars.payment.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<AlertTriangle className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{termsCopy.pillars.liability.title}
							</Typography>
							<Typography variant="p" color="muted">
								{termsCopy.pillars.liability.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="space-y-8">
				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.service.title}</Typography>
					{termsCopy.sections.service.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.plans.title}</Typography>
					<div className="space-y-6 p-6">
						<SubscriptionPlanCard
							title={freePlan.title}
							subtitle={freePlan.subtitle}
							price={freePlan.price}
							unit={freePlan.unit}
							features={freePlan.features}
							buttonText={termsCopy.buttons.startFree}
							buttonVariant="primary"
						/>

						<div className="space-y-3">
							{creditPacks.map((pack) => (
								<CreditPackCard
									key={pack.id}
									title={pack.title}
									credits={pack.credits}
									price={pack.price}
									description={pack.description}
									metaLabel={
										language === "en"
											? `${pack.credits} credits • ${Math.floor(pack.credits / VIDEO_PROJECT_CREDIT_COST)} videos`
											: `${pack.credits} credits • ${Math.floor(pack.credits / VIDEO_PROJECT_CREDIT_COST)} videos`
									}
									highlight={pack.highlight}
									highlightLabel={language === "en" ? "Popular" : "Populaire"}
									buttonText={
										language === "en" ? `${pack.price}EUR` : `${pack.price}EUR`
									}
									disabled
									onAction={() => {}}
								/>
							))}
						</div>

						{subscriptionPlans.length > 0 &&
							subscriptionPlans.map((plan) => (
								<SubscriptionPlanCard
									key={plan.id}
									{...plan}
									buttonText={`${termsCopy.buttons.switchToPrefix} ${plan.title}`}
									buttonVariant="outline"
								/>
							))}
					</div>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.projects.title}</Typography>
					<List
						variant="dot"
						size="default"
							items={[
								...termsCopy.sections.projects.items,
								...(creatorPack
								? [
										language === "en"
											? `${VIDEO_PROJECT_CREDIT_COST} credits are consumed when creating a new video project.`
											: `${VIDEO_PROJECT_CREDIT_COST} credits sont consommes lors de la creation d'un nouveau projet video.`,
									]
								: []),
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.billing.title}</Typography>
					<List
						variant="dot"
						size="default"
							items={[
							...(creatorPack
								? [
										language === "en"
											? `Credit packs are billed one time. Example: ${creatorPack.title} includes ${creatorPack.credits} credits for ${creatorPack.price}EUR.`
											: `Les packs de credits sont factures en une fois. Exemple: ${creatorPack.title} inclut ${creatorPack.credits} credits pour ${creatorPack.price}EUR.`,
									]
								: []),
							...termsCopy.sections.billing.items.slice(0, 1),
							language === "en"
								? `No invoice is issued for the ${freePlan.title.toLowerCase()} plan.`
								: `Aucune facture n'est emise pour le plan ${freePlan.title.toLowerCase()}.`,
							termsCopy.sections.billing.items[1],
							...(proPlan
								? [
										language === "en"
											? `The ${proPlan.title} subscription remains optional and renews automatically every month at ${proPlan.price}EUR when activated.`
											: `L'abonnement ${proPlan.title} reste optionnel et se renouvelle automatiquement chaque mois au tarif de ${proPlan.price}EUR lorsqu'il est active.`,
									]
								: []),
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.data.title}</Typography>
					<List
						variant="dot"
						size="default"
						items={[...termsCopy.sections.data.items]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.liability.title}</Typography>
					<Typography variant="p">{termsCopy.sections.liability.intro}</Typography>
					<List
						variant="dot"
						size="default"
						items={[...termsCopy.sections.liability.items]}
					/>
					<Typography variant="p" className="mt-3">
						{termsCopy.sections.liability.outro}
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{termsCopy.sections.changes.title}</Typography>
					<Typography variant="p">{termsCopy.sections.changes.paragraph}</Typography>
				</section>
			</div>
		</MarketingPublicPageShell>
	);
}
