"use client";

import { FREE_PLAN, SUBSCRIPTION_PLANS } from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthModal } from "@/components/auth/AuthModal";
import { SubscriptionPlanCard } from "@/components/pricing/SubscriptionPlanCard";

export function MarketingPricing() {
	const router = useRouter();
	const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

	return (
		<div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
			{/* PLAN FREE : Plus sobre */}
			<div className="order-2 md:order-1">
				<SubscriptionPlanCard
					title={FREE_PLAN.title}
					subtitle={FREE_PLAN.subtitle}
					price={FREE_PLAN.price}
					unit={FREE_PLAN.unit}
					features={FREE_PLAN.features}
					buttonText="Essayer gratuitement"
					buttonVariant="ghost"
					className="rounded-[2rem] border-border bg-surface/70 shadow-[0_20px_48px_-30px_rgba(0,0,0,0.7)] transition-all hover:bg-surface"
					onAction={() => router.push("/login?mode=signup")}
				/>
			</div>

			{/* PLAN PRO : Le "Hero" du pricing */}
			{SUBSCRIPTION_PLANS.length > 0 &&
				SUBSCRIPTION_PLANS.map((plan) => (
					<div key={plan.id} className="relative order-1 md:order-2 group">
						<div className="absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-primary px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-primary-foreground shadow-lg shadow-primary/30">
							Recommandé
						</div>

						<SubscriptionPlanCard
							{...plan}
							buttonText={`Passer a ${plan.title}`}
							buttonVariant="primary"
							className="scale-105 rounded-[2.5rem] border-2 border-primary bg-panel shadow-[0_32px_64px_-20px_rgba(255,0,122,0.28)]"
							onAction={() => setIsAuthModalOpen(true)}
						/>
					</div>
				))}
			<AuthModal
				open={isAuthModalOpen}
				defaultMode="signup"
				onOpenChange={setIsAuthModalOpen}
			/>
		</div>
	);
}
