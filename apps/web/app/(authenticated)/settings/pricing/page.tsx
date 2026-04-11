"use client";

import {
	getCreditPacks,
	getFreePlan,
	VIDEO_PROJECT_CREDIT_COST,
} from "@framly/shared";
import {
	ArrowRight,
	Clock3,
	Coins,
	CreditCard,
	ShieldCheck,
	Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CreditPackCard } from "@/components/pricing/CreditPackCard";
import { PricingFeatureCard } from "@/components/pricing/PricingFeatureCard";
import { PricingStatCard } from "@/components/pricing/PricingStatCard";
import { Button, buttonVariants } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

function interpolate(template: string, values: Record<string, string | number>) {
	return Object.entries(values).reduce(
		(result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
		template,
	);
}

export default function PricingSettings() {
	const hasShownToast = useRef(false);
	const searchParams = useSearchParams();
	const { copy, language } = useLanguage();
	const { credits, profile, refreshProfile } = useUser();
	const [loadingId, setLoadingId] = useState<string | null>(null);
	const pricingCopy = copy.settings.pricing;
	const freePlan = getFreePlan(language);
	const creditPacks = getCreditPacks(language);

	const packCopyById = useMemo(
		() => pricingCopy.packs.items,
		[pricingCopy.packs.items],
	);

	const handleCreditPackCheckout = async (packId: string) => {
		setLoadingId(packId);
		try {
			const { data } = await apiClient.post("/billing/create-checkout", {
				priceId: packId,
				isSubscription: false,
			});

			if (data.url) window.location.href = data.url;
		} catch {
			toast.error(pricingCopy.toasts.checkoutError);
		} finally {
			setLoadingId(null);
		}
	};

	const handleOpenPortal = async () => {
		setLoadingId("portal");
		try {
			const { data } = await apiClient.post("/billing/create-portal");
			if (data.url) window.location.href = data.url;
		} catch {
			toast.error(pricingCopy.toasts.portalError);
		} finally {
			setLoadingId(null);
		}
	};

	useEffect(() => {
		if (hasShownToast.current) return;

		if (searchParams.get("success")) {
			toast.success(pricingCopy.toasts.success);
			void refreshProfile();
		}

		if (searchParams.get("canceled")) {
			toast.message(pricingCopy.toasts.canceled);
		}

		hasShownToast.current = true;
	}, [pricingCopy.toasts, refreshProfile, searchParams]);

	return (
		<div className="space-y-10">
			<Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-brand-soft via-surface to-surface-2">
				<CardHeader className="gap-5">
					<div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/15 bg-surface-2 px-3 py-1 text-sm text-primary">
						<Sparkles className="h-4 w-4" />
						<span>{pricingCopy.hero.badge}</span>
					</div>

					<div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
						<div className="space-y-2">
							<CardTitle>{pricingCopy.hero.title}</CardTitle>
							<CardDescription className="max-w-2xl text-muted-foreground">
								{pricingCopy.hero.description}
							</CardDescription>
						</div>

						<Link
							href="/projects/new"
							className={buttonVariants({ variant: "primary" })}
						>
							{pricingCopy.hero.primaryCta}
						</Link>
					</div>
				</CardHeader>

				<CardContent className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
					<PricingStatCard
						icon={Coins}
						label={pricingCopy.hero.statLabel}
						value={credits}
						description={interpolate(pricingCopy.hero.statDescription, {
							includedCredits: freePlan.includedCredits,
						})}
					/>

					<div className="rounded-[calc(var(--radius)+0.25rem)] border border-border bg-surface-2 p-5">
						<List
							items={[...pricingCopy.hero.points]}
							variant="check"
							color="primary"
							textColor="muted"
							size="sm"
						/>
					</div>
				</CardContent>

				<CardFooter>
					<Typography variant="sm" color="muted" italic>
						{pricingCopy.hero.footer}
					</Typography>
				</CardFooter>
			</Card>

			<section className="space-y-4">
				<SectionHeader
					title={pricingCopy.packs.title}
					description={pricingCopy.packs.description}
				/>

				<div className="grid gap-4">
					{creditPacks.map((pack) => {
						const itemCopy = packCopyById[pack.id as keyof typeof packCopyById];

						return (
							<CreditPackCard
								key={pack.id}
								title={itemCopy?.title ?? pack.title}
								credits={pack.credits}
								price={pack.price}
								description={itemCopy?.description ?? pack.description}
								metaLabel={`${pack.credits} ${pricingCopy.packs.metaSuffix} • ${Math.floor(pack.credits / VIDEO_PROJECT_CREDIT_COST)} videos`}
								highlight={pack.highlight}
								highlightLabel={pricingCopy.packs.highlight}
								buttonText={interpolate(pricingCopy.packs.buttonLabel, {
									price: pack.price,
								})}
								isLoading={loadingId === pack.id}
								onAction={() => handleCreditPackCheckout(pack.id)}
							/>
						);
					})}
				</div>
			</section>

			<div className="grid gap-6 xl:grid-cols-2">
				<Card variant="muted" className="border border-border/70 bg-surface/80">
					<CardHeader>
						<CardTitle>{pricingCopy.howItWorks.title}</CardTitle>
						<CardDescription className="text-muted-foreground">
							{pricingCopy.howItWorks.description}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<List
							items={[...pricingCopy.howItWorks.steps]}
							variant="number"
							color="primary"
							textColor="muted"
						/>
					</CardContent>
				</Card>

				<Card variant="dashed" className="border-border/80 bg-surface/60">
					<CardHeader>
						<CardTitle>{pricingCopy.subscription.title}</CardTitle>
						<CardDescription className="text-muted-foreground">
							{pricingCopy.subscription.description}
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-4">
						<PricingFeatureCard
							icon={ShieldCheck}
							title={pricingCopy.subscription.cards[0].title}
							description={pricingCopy.subscription.cards[0].description}
						/>
						<PricingFeatureCard
							icon={Clock3}
							title={pricingCopy.subscription.cards[1].title}
							description={pricingCopy.subscription.cards[1].description}
						/>
					</CardContent>
					<CardFooter className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
						<Typography variant="sm" color="muted">
							{pricingCopy.subscription.footer}
						</Typography>
						<Link
							href="/support"
							className={buttonVariants({ variant: "outline" })}
						>
							{pricingCopy.subscription.cta}
							<ArrowRight className="h-4 w-4" />
						</Link>
					</CardFooter>
				</Card>
			</div>

			{profile?.stripeCustomerId && (
				<Card variant="dashed" className="border-border/80 bg-surface/60">
					<CardContent className="pt-6">
						<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex items-center gap-4">
								<div className="rounded-[calc(var(--radius)+0.25rem)] border border-border bg-surface-2 p-3 text-primary">
									<CreditCard className="h-6 w-6" />
								</div>
								<div>
									<CardTitle>{pricingCopy.portal.title}</CardTitle>
									<Typography variant="sm" color="muted">
										{pricingCopy.portal.description}
									</Typography>
								</div>
							</div>

							<Button
								onClick={handleOpenPortal}
								variant="outline"
								loading={loadingId === "portal"}
								disabled={!!loadingId && loadingId !== "portal"}
							>
								{pricingCopy.portal.button}
							</Button>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
