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
					buttonText="Commencer"
					buttonVariant="ghost"
					className="bg-white/50 border-slate-200 rounded-[2rem] hover:bg-white transition-all shadow-sm"
					onAction={() => router.push("/")}
				/>
			</div>

			{/* PLAN PRO : Le "Hero" du pricing */}
			{SUBSCRIPTION_PLANS.length > 0 &&
				SUBSCRIPTION_PLANS.map((plan) => (
					<div key={plan.id} className="relative order-1 md:order-2 group">
						<div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 bg-primary text-white text-[10px] font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg shadow-primary/30">
							Recommandé
						</div>

						<SubscriptionPlanCard
							{...plan}
							buttonText={`Passer à ${plan.title}`}
							buttonVariant="primary"
							className="border-2 border-primary bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(59,130,246,0.2)] scale-105"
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
