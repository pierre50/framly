"use client";

import { useLanguage } from "@/context/LanguageContext";
import { MarketingPricing } from "./MarketingPricing";
import { MarketingFrame } from "./MarketingFrame";
import { MarketingPublicPageShell } from "./MarketingPublicPageShell";
import { MarketingSectionHeader } from "./MarketingSectionHeader";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingPricingPageContent() {
	const { copy } = useLanguage();
	const pageCopy = copy.marketing.pricing.page;

	return (
		<MarketingPublicPageShell
			eyebrow={copy.marketing.pricing.recommended}
			title={
				<>
					{pageCopy.titleStart} <br className="md:hidden" />
					<span className="text-primary">{pageCopy.titleHighlight}</span>
				</>
			}
			description={pageCopy.description}
			containerSize="7xl"
			className="pb-12 md:pb-16"
		>
			<div className="mx-auto max-w-4xl">
				<MarketingPricing />
			</div>

			<div className="mx-auto max-w-5xl">
					<MarketingSectionHeader
						align="center"
						className="mb-12"
						title={pageCopy.faqTitle}
						titleClassName="text-3xl md:text-4xl"
					/>

					<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
						{pageCopy.faq.map((item, index) => (
							<MarketingFrame
								key={item.question}
								variant={index === 1 ? "panel" : "ghost"}
								className="marketing-reveal p-6"
							>
								<div className="space-y-3">
									<MarketingTypography variant="cardTitle" className="text-lg">
										{item.question}
									</MarketingTypography>
									<MarketingTypography
										variant="body"
										color="muted"
										className="text-sm leading-relaxed"
									>
										{item.answer}
									</MarketingTypography>
								</div>
							</MarketingFrame>
							))}
						</div>
			</div>

			<div className="space-y-2 text-center">
				<MarketingTypography
					variant="body"
					color="muted"
					className="text-sm italic"
				>
					{pageCopy.disclaimerFree}
				</MarketingTypography>
				<MarketingTypography
					variant="body"
					color="muted"
					className="text-sm italic"
				>
					{pageCopy.disclaimerStripe}
				</MarketingTypography>
			</div>
		</MarketingPublicPageShell>
	);
}
