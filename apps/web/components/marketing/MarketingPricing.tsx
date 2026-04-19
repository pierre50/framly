"use client";

import {
	getCreditPacks,
	getFreePlan,
	VIDEO_PROJECT_CREDIT_COST,
} from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthModal } from "@/components/auth/AuthModal";
import { CreditPackCard } from "@/components/pricing/CreditPackCard";
import { SubscriptionPlanCard } from "@/components/pricing/SubscriptionPlanCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

export function MarketingPricing() {
	const { copy, language } = useLanguage();
	const router = useRouter();
	const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
	const freePlan = getFreePlan(language);
	const creditPacks = getCreditPacks(language);

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
			<div className="marketing-reveal marketing-delay-1 order-2 md:order-1">
				<SubscriptionPlanCard
					title={freePlan.title}
					subtitle={freePlan.subtitle}
					price={freePlan.price}
					unit={freePlan.unit}
					features={freePlan.features}
					buttonText={copy.marketing.pricing.tryFree}
					buttonVariant="ghost"
					className="rounded-[2rem] border-border bg-surface/70 shadow-[0_20px_48px_-30px_rgba(0,0,0,0.7)] transition-all hover:bg-surface"
					onAction={() => router.push("/login?mode=signup")}
				/>
			</div>

			<div className="marketing-reveal marketing-delay-2 relative order-1 md:order-2 group">
				<div className="absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-primary px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-primary-foreground shadow-[0_18px_38px_-18px_hsl(var(--primary)/0.38)]">
					{copy.marketing.pricing.recommended}
				</div>

				<Card className="rounded-[2.5rem] border border-primary/24 bg-panel shadow-[0_28px_58px_-24px_hsl(var(--primary)/0.22)]">
					<CardHeader className="space-y-2">
						<CardTitle asChild>
							<Typography variant="div" className="text-2xl">
								{language === "en" ? "Credit packs" : "Packs de credits"}
							</Typography>
						</CardTitle>
						<Typography color="muted">
							{language === "en"
								? `${VIDEO_PROJECT_CREDIT_COST} credits = 1 new video project.`
								: `${VIDEO_PROJECT_CREDIT_COST} credits = 1 nouveau projet video.`}
						</Typography>
					</CardHeader>
					<CardContent className="space-y-3">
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
								highlightLabel={copy.marketing.pricing.recommended}
								buttonText={
									language === "en" ? `From ${pack.price}€` : `Des ${pack.price}€`
								}
								variant="marketing"
								onAction={() => setIsAuthModalOpen(true)}
							/>
						))}
						<Typography variant="sm" color="muted" className="pt-2">
							{language === "en"
								? "An optional studio subscription remains available for teams needing support and account management."
								: "Une offre studio accompagnee reste possible pour les equipes qui ont besoin de support et de suivi."}
						</Typography>
					</CardContent>
				</Card>
			</div>
			<AuthModal
				open={isAuthModalOpen}
				defaultMode="signup"
				onOpenChange={setIsAuthModalOpen}
			/>
		</div>
	);
}
