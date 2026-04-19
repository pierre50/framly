"use client";

import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";

export function MarketingTrustBar() {
	const { copy } = useLanguage();
	const creatorProof = copy.marketing.creatorProof;

	return (
		<MarketingSection variant="slate" className="py-16 md:py-18" id="creator-proof">
			<div className="space-y-8">
				<MarketingSectionHeader
					eyebrow={creatorProof.eyebrow}
					title={creatorProof.title}
					description={creatorProof.description}
					className="max-w-3xl"
				/>

				<div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
					<div className="marketing-panel-ink rounded-[2rem] p-6">
						<div className="space-y-4">
							<div className="text-[11px] uppercase tracking-[0.24em] text-white/42">
								{copy.marketing.trustBar.description}
							</div>
							<div className="text-2xl font-black tracking-[-0.04em] text-white">
								{creatorProof.signals[0]}
							</div>
							<div className="text-sm leading-relaxed text-white/66">
								{creatorProof.audiences[0].description}
							</div>
						</div>
						<div className="mt-6 grid gap-3">
							{copy.marketing.trustBar.items.map((item) => (
								<Badge
									key={item}
									variant="outline"
									className="justify-start rounded-full border-white/10 bg-white/[0.03] px-3 py-2 text-white/70"
								>
									{item}
								</Badge>
							))}
						</div>
					</div>

					<div className="marketing-panel-matte rounded-[2rem] p-5">
						<div className="grid gap-3 sm:grid-cols-3">
							{creatorProof.audiences.map((item, index) => (
								<div
									key={item.title}
									className="marketing-reveal rounded-[1.35rem] border border-white/8 bg-black/16 p-4"
									style={{ animationDelay: `${index * 0.12}s` }}
								>
									<div className="text-[11px] uppercase tracking-[0.24em] text-white/42">
										{item.label}
									</div>
									<div className="mt-3 text-lg font-semibold tracking-tight text-white">
										{item.title}
									</div>
									<div className="mt-2 text-sm leading-relaxed text-white/62">
										{item.description}
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
