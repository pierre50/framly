"use client";

import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingFrame } from "./MarketingFrame";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingFormatGallery() {
	const { copy } = useLanguage();
	const gallery = copy.marketing.formatGallery;

	return (
		<MarketingSection variant="gradient" id="format-gallery" className="py-18 md:py-22">
			<div className="space-y-10">
				<MarketingSectionHeader
					eyebrow={gallery.eyebrow}
					title={gallery.title}
					description={gallery.description}
					align="center"
					className="max-w-3xl"
				/>

				<div className="grid gap-5 xl:grid-cols-[1.08fr_0.92fr]">
					<div className="grid gap-5 md:grid-cols-2">
						{gallery.items.slice(0, 4).map((item, index) => (
							<MarketingFrame
								key={item.title}
								className={`marketing-reveal min-h-[14rem] p-5 ${index === 0 ? "md:col-span-2" : ""}`}
								glow={index === 0 ? "primary" : "none"}
								style={{ animationDelay: `${index * 0.12}s` }}
							>
								<div className="flex h-full flex-col justify-between space-y-10">
									<div className="flex flex-wrap items-start justify-between gap-3">
										<Badge variant="outline" className="rounded-full border-white/10 bg-white/[0.04] text-white/74">
											{item.tag}
										</Badge>
										<MarketingTypography
											variant="overline"
											color="white"
											className="max-w-[10rem] text-right text-white/38"
										>
											{item.metric}
										</MarketingTypography>
									</div>

									<div className="space-y-3">
										<MarketingTypography
											variant="cardTitle"
											color="white"
											className="text-[1.55rem] leading-[1.02] text-white/94"
										>
											{item.title}
										</MarketingTypography>
										<MarketingTypography
											variant="body"
											color="white"
											className="text-sm leading-relaxed text-white/60"
										>
											{item.description}
										</MarketingTypography>
									</div>
								</div>
							</MarketingFrame>
						))}
					</div>

					<MarketingFrame className="marketing-reveal p-6 sm:p-7 xl:sticky xl:top-28" variant="ghost">
						<div className="space-y-5">
							<MarketingTypography variant="overline" color="white" className="text-white/38">
								{gallery.spotlightLabel}
							</MarketingTypography>
							<div className="space-y-6">
								<div className="flex flex-wrap items-start justify-between gap-3">
									<MarketingTypography variant="overline" color="white" className="text-white/52">
										{gallery.spotlightTopline}
									</MarketingTypography>
									<MarketingTypography
										variant="overline"
										color="white"
										className="max-w-[10rem] text-right text-white/52"
									>
										{gallery.spotlightMetric}
									</MarketingTypography>
								</div>
								<div className="space-y-4">
									<MarketingTypography
										variant="cardTitle"
										color="white"
										className="max-w-md text-[2rem] leading-[1.02]"
									>
										{gallery.spotlightTitle}
									</MarketingTypography>
									<MarketingTypography
										variant="body"
										color="white"
										className="max-w-md text-sm leading-relaxed text-white/68"
									>
										{gallery.spotlightDescription}
									</MarketingTypography>
								</div>
								<div className="grid gap-3">
									{gallery.spotlightPills.map((item) => (
										<MarketingTypography
											key={item}
											asChild
											variant="body"
											color="white"
											className="text-sm font-medium text-white/70"
										>
											<div className="marketing-card-quiet rounded-[1.1rem] px-4 py-3">
												{item}
											</div>
										</MarketingTypography>
									))}
								</div>
							</div>
						</div>
					</MarketingFrame>
				</div>
			</div>
		</MarketingSection>
	);
}
