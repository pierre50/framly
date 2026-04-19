"use client";

import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingFrame } from "./MarketingFrame";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingHowItWorks() {
	const { copy } = useLanguage();
	const workflow = copy.marketing.workflowStudio;

	return (
		<MarketingSection variant="gradient" id="workflow-studio" className="py-22 md:py-26">
			<div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
				<div className="space-y-7 lg:sticky lg:top-28">
					<MarketingSectionHeader
						eyebrow={workflow.eyebrow}
						title={workflow.title}
						description={workflow.description}
					/>

					<div className="marketing-panel-matte rounded-[2rem] p-6">
						<div className="grid gap-3">
							{workflow.summary.map((item) => (
								<MarketingTypography
									key={item}
									asChild
									variant="body"
									color="white"
									className="text-sm font-medium text-white/74"
								>
									<div className="rounded-[1.2rem] border border-white/8 bg-black/14 px-4 py-3">
										{item}
									</div>
								</MarketingTypography>
							))}
						</div>
					</div>
				</div>

				<div className="grid gap-5">
					{workflow.steps.map((step, index) => (
						<MarketingFrame
							key={step.badge}
							variant={index === 1 ? "spotlight" : "panel"}
							glow={index === 1 ? "primary" : "none"}
							className="marketing-reveal p-5 sm:p-6"
							style={{ animationDelay: `${index * 0.14}s` }}
						>
							<div className="grid gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
								<div className="space-y-4">
									<Badge
										variant={index === 1 ? "glass" : "outline"}
										className={`rounded-full ${index === 1 ? "text-white" : "bg-white/[0.03] text-white/72"}`}
									>
										{step.badge}
									</Badge>

									<div className="space-y-3">
										<MarketingTypography
											variant="cardTitle"
											color={index === 1 ? "white" : "default"}
										>
											{step.title}
										</MarketingTypography>
										<MarketingTypography
											variant="body"
											color={index === 1 ? "mutedDark" : "muted"}
											className="text-base"
										>
											{step.description}
										</MarketingTypography>
									</div>
								</div>

								<div className="space-y-3">
									<div className="rounded-[1.5rem] border border-white/10 bg-black/18 p-4">
										<MarketingTypography variant="overline" color="white" className="text-white/42">
											{step.panelTitle}
										</MarketingTypography>
										<MarketingTypography variant="body" color="white" className="mt-3 text-sm leading-relaxed text-white/72">
											{step.panelDescription}
										</MarketingTypography>
									</div>

									<div className="flex flex-wrap gap-3">
										{step.items.map((item) => (
											<MarketingTypography
												key={item}
												asChild
												variant="body"
												color="white"
												className={`text-sm font-medium ${
													index === 1 ? "text-white/82" : "text-white/72"
												}`}
											>
												<div
													className={`marketing-card-quiet rounded-full px-4 py-2.5 ${
														index === 1
															? "border-white/10 bg-white/[0.05]"
															: ""
													}`}
												>
													{item}
												</div>
											</MarketingTypography>
										))}
									</div>

									{index < workflow.steps.length - 1 ? (
										<div className="flex justify-end pt-1 text-white/32">
											<ArrowRight className="h-5 w-5" />
										</div>
									) : null}
								</div>
							</div>
						</MarketingFrame>
					))}
				</div>
			</div>
		</MarketingSection>
	);
}
