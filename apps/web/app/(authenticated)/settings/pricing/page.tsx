"use client";

import { FREE_PLAN, SUBSCRIPTION_PLANS } from "@framly/shared";
import { CreditCard, InfinityIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SubscriptionPlanCard } from "@/components/pricing/SubscriptionPlanCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { Progress } from "@/components/ui/Progress";
import { Typography } from "@/components/ui/Typography";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

export default function PricingSettings() {
	const hasShownToast = useRef(false);
	const { profile, isPro, plan: currentPlan } = useUser();
	const [loadingId, setLoadingId] = useState<string | null>(null);

	const analysesRemaining = profile?.analysesRemaining ?? 0;
	const isUnlimited = isPro;
	const maxAnalyses = FREE_PLAN.limits.maxAnalyses;
	const percentage = Math.min(
		((maxAnalyses - analysesRemaining) / maxAnalyses) * 100,
		100,
	);

	const searchParams = useSearchParams();

	const handleCheckout = async (priceId: string) => {
		setLoadingId(priceId);
		try {
			const { data } = await apiClient.post("/billing/create-checkout", {
				priceId,
				isSubscription: true,
			});
			if (data.url) window.location.href = data.url;
		} catch (_) {
			toast.error("Erreur lors de l'initialisation du paiement");
		} finally {
			setLoadingId(null);
		}
	};

	const handleOpenPortal = async () => {
		setLoadingId("portal");
		try {
			const { data } = await apiClient.post("/billing/create-portal");
			if (data.url) window.location.href = data.url;
		} catch (_) {
			toast.error("Impossible d'ouvrir le portail de facturation");
		} finally {
			setLoadingId(null);
		}
	};

	useEffect(() => {
		if (hasShownToast.current) return;
		if (searchParams.get("success")) {
			toast.success("Compte mis à jour !");
		}
		hasShownToast.current = true;
	}, [searchParams]);

	return (
		<div className="space-y-10">
			{/* 1. RÉCAPITULATIF DU PLAN */}
			<Card>
				<CardHeader>
					<div className="flex justify-between items-start">
						<CardTitle>Votre abonnement</CardTitle>

						{isPro && <Badge variant="primaryGlass">Membre Pro</Badge>}
					</div>
					<CardDescription>
						Vous utilisez actuellement le plan{" "}
						<Typography variant="sm" bold color="primary" className="uppercase">
							{currentPlan.title}
						</Typography>
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="space-y-6">
						<div className="space-y-3">
							<div className="flex justify-between items-end">
								<div className="flex items-center gap-2">
									{isUnlimited ? (
										<InfinityIcon className="h-8 w-8 inline-block" />
									) : (
										<Typography variant="h1" color="primary">
											{analysesRemaining}
										</Typography>
									)}
									<Typography bold>
										{isUnlimited
											? "Analyses illimitées"
											: `analyse(s) restante(s) sur ${maxAnalyses}`}
									</Typography>
								</div>
								{!isUnlimited && (
									<Typography variant="sm" color="muted">
										{Math.round(percentage)}%
									</Typography>
								)}
							</div>

							{!isUnlimited && (
								<Progress value={percentage} className="h-2.5 bg-muted/50" />
							)}
						</div>
					</div>
				</CardContent>

				<CardFooter>
					<Typography variant="sm" color="muted" italic>
						{isPro ? (
							<>Vous profitez d'analyses illimitées.</>
						) : (
							<>Passez au plan Pro pour des analyses illimitées.</>
						)}
					</Typography>
				</CardFooter>
			</Card>

			{!isPro && (
				<div className="space-y-6">
					<Typography variant="h3">Améliorer votre compte</Typography>
					<div className="grid grid-cols-1 gap-6">
						{SUBSCRIPTION_PLANS.map((plan) => (
							<SubscriptionPlanCard
								key={plan.id}
								{...plan}
								buttonText={`Passer à l'offre ${plan.title}`}
								isLoading={loadingId === plan.stripePriceId}
								onAction={() => handleCheckout(plan.stripePriceId)}
							/>
						))}
					</div>
				</div>
			)}

			{profile?.stripeCustomerId && (
				<Card variant="dashed">
					<CardContent className="pt-6">
						<div className="flex flex-col sm:flex-row items-center justify-between gap-4">
							<div className="flex items-center gap-4">
								<IconBox variant="glass" size="xl" icon={CreditCard} />

								<div>
									<CardTitle>Facturation & Portail</CardTitle>
									<Typography variant="sm" color="muted">
										Téléchargez vos factures et modifiez votre moyen de
										paiement.
									</Typography>
								</div>
							</div>
							<Button
								onClick={handleOpenPortal}
								variant="outline"
								loading={loadingId === "portal"}
								disabled={!!loadingId && loadingId !== "portal"}
							>
								Gérer sur Stripe
							</Button>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
