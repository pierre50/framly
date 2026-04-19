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
	const groups = [features.cards.slice(0, 2), features.cards.slice(2, 4)];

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
					{groups.map((group, groupIndex) => {
						return (
							<MarketingFrame
								key={groupIndex}
								variant={groupIndex === 0 ? "panel" : "ghost"}
								glow={groupIndex === 0 ? "primary" : "none"}
								className="marketing-reveal min-h-[17rem] p-5 sm:p-6"
								style={{ animationDelay: `${groupIndex * 0.12}s` }}
							>
								<div className="space-y-6">
									{group.map((card, index) => {
										const iconIndex = groupIndex * 2 + index;
										const Icon = icons[iconIndex] ?? Workflow;

										return (
											<div
												key={card.title}
												className="grid gap-5 border-b border-white/6 pb-6 last:border-b-0 last:pb-0 md:grid-cols-[auto_1fr]"
											>
												<IconBox
													icon={Icon}
													size="xl"
													className={
														groupIndex === 0
															? "bg-primary/10 text-primary ring-4 ring-primary/8"
															: "bg-white/6 text-white ring-4 ring-white/4"
													}
												/>
												<div className="space-y-4">
													<div className="space-y-3">
														<MarketingTypography
															variant="cardTitle"
															color="white"
															className="text-[1.55rem] leading-[1.04] text-white/94"
														>
															{card.title}
														</MarketingTypography>
														<MarketingTypography
															variant="body"
															color="white"
															className="text-base text-white/62"
														>
															{card.description}
														</MarketingTypography>
													</div>

													<div className="grid gap-2">
														{card.items.map((item) => (
															<MarketingTypography
																key={item}
																variant="body"
																color="white"
																className="text-sm text-white/72"
															>
																{item}
															</MarketingTypography>
														))}
													</div>
												</div>
											</div>
										);
									})}
								</div>
							</MarketingFrame>
						);
					})}
				</div>
			</div>
		</MarketingSection>
	);
}
