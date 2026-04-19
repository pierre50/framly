"use client";

import { Activity, Layers3, Radar, Workflow } from "lucide-react";
import { IconBox } from "@/components/ui/IconBox";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingFrame } from "./MarketingFrame";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";
import { MarketingTypography } from "./MarketingTypography";

const icons = [Workflow, Layers3, Activity, Radar] as const;

export function MarketingFeatures() {
	const { copy } = useLanguage();
	const features = copy.marketing.features;

	return (
		<MarketingSection variant="slate" id="why-framly" className="py-20 md:py-24">
			<div className="space-y-10">
				<MarketingSectionHeader
					eyebrow={features.eyebrow}
					title={features.title}
					description={features.description}
					className="max-w-3xl"
				/>

				<div className="grid gap-5 md:grid-cols-2">
					{features.cards.map((card, index) => {
						const Icon = icons[index] ?? Workflow;
						return (
							<MarketingFrame
								key={card.title}
								variant={index === 1 ? "spotlight" : index === 3 ? "ghost" : "default"}
								glow={index === 1 ? "primary" : index === 0 ? "cyan" : "none"}
								className="marketing-reveal min-h-[17rem] p-5 sm:p-6"
								style={{ animationDelay: `${index * 0.12}s` }}
							>
								<div className="flex h-full flex-col justify-between gap-8">
									<div className="space-y-5">
										<IconBox
											icon={Icon}
											size="xl"
											className={
												index === 1
													? "bg-white/10 text-white ring-4 ring-white/6"
													: "bg-primary/12 text-primary ring-4 ring-primary/10"
											}
										/>
										<div className="space-y-3">
											<MarketingTypography
												variant="cardTitle"
												color={index === 1 ? "white" : "default"}
												className={index === 1 ? undefined : "text-white/94"}
											>
												{card.title}
											</MarketingTypography>
											<MarketingTypography
												variant="body"
												color={index === 1 ? "mutedDark" : "muted"}
												className={index === 1 ? "text-base" : "text-base text-white/60"}
											>
												{card.description}
											</MarketingTypography>
										</div>
									</div>

									<div className="grid gap-3">
										{card.items.map((item) => (
											<div
												key={item}
												className={`rounded-[1.2rem] border px-4 py-3 text-sm font-medium ${
													index === 1
														? "border-white/10 bg-white/[0.06] text-white/82"
														: "border-white/8 bg-white/[0.03] text-white/70"
												}`}
											>
												{item}
											</div>
										))}
									</div>
								</div>
							</MarketingFrame>
						);
					})}
				</div>
			</div>
		</MarketingSection>
	);
}
