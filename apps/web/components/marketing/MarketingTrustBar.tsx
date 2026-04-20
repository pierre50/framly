"use client";

import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingTrustBar() {
	const { copy } = useLanguage();
	const creatorProof = copy.marketing.creatorProof;

	return (
		<MarketingSection variant="slate" className="py-14 md:py-16" id="creator-proof">
			<div className="space-y-7">
				<MarketingSectionHeader
					eyebrow={creatorProof.eyebrow}
					title={creatorProof.title}
					description={creatorProof.description}
					className="max-w-3xl"
				/>

				<div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
					<div className="marketing-panel-ink rounded-[2rem] p-6">
						<div className="space-y-4">
							<MarketingTypography variant="overline" color="white" className="text-white/42">
								{copy.marketing.trustBar.description}
							</MarketingTypography>
							<MarketingTypography variant="cardTitle" color="white" className="text-[2rem] leading-[1.02]">
								{creatorProof.signals[0]}
							</MarketingTypography>
							<MarketingTypography variant="body" color="white" className="text-sm leading-relaxed text-white/66">
								{creatorProof.audiences[0].description}
							</MarketingTypography>
						</div>
						<div className="mt-6 grid gap-3">
							{copy.marketing.trustBar.items.map((item) => (
								<Badge
									key={item}
									variant="outline"
									className="justify-start rounded-full border-border/80 bg-surface/42 px-3 py-2 text-white/70"
								>
									{item}
								</Badge>
							))}
						</div>
					</div>

					<div className="marketing-panel-matte rounded-[2rem] p-5">
						<div className="divide-y divide-white/6">
							{creatorProof.audiences.map((item, index) => (
								<div
									key={item.title}
									className="marketing-reveal grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[8rem_1fr]"
									style={{ animationDelay: `${index * 0.12}s` }}
								>
									<MarketingTypography variant="overline" color="white" className="text-white/42">
										{item.label}
									</MarketingTypography>
									<div className="space-y-2">
										<MarketingTypography
											variant="cardTitle"
											color="white"
											className="text-[1.35rem] leading-[1.04]"
										>
											{item.title}
										</MarketingTypography>
										<MarketingTypography variant="body" color="white" className="text-sm leading-relaxed text-white/62">
											{item.description}
										</MarketingTypography>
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
