"use client";

import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingFrame } from "./MarketingFrame";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";

export function MarketingFormatGallery() {
	const { copy } = useLanguage();
	const gallery = copy.marketing.formatGallery;

	return (
		<MarketingSection variant="gradient" id="format-gallery" className="py-20 md:py-24">
			<div className="space-y-10">
				<MarketingSectionHeader
					eyebrow={gallery.eyebrow}
					title={gallery.title}
					description={gallery.description}
					align="center"
					className="max-w-3xl"
				/>

				<div className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
					<div className="grid gap-5 md:grid-cols-2">
						{gallery.items.slice(0, 4).map((item, index) => (
							<MarketingFrame
								key={item.title}
								className={`marketing-reveal min-h-[14rem] p-5 ${index === 0 ? "md:col-span-2" : ""}`}
								glow={index % 2 === 0 ? "primary" : "cyan"}
								style={{ animationDelay: `${index * 0.12}s` }}
							>
								<div className="flex h-full flex-col justify-between space-y-10">
									<div className="flex items-center justify-between">
										<Badge variant="outline" className="rounded-full border-white/10 bg-white/[0.04] text-white/74">
											{item.tag}
										</Badge>
										<span className="text-[11px] uppercase tracking-[0.22em] text-white/38">
											{item.metric}
										</span>
									</div>

									<div className="space-y-3">
										<div className="text-xl font-semibold tracking-tight text-white/94">
											{item.title}
										</div>
										<div className="text-sm leading-relaxed text-white/60">
											{item.description}
										</div>
									</div>
								</div>
							</MarketingFrame>
						))}
					</div>

					<MarketingFrame className="marketing-reveal p-6 sm:p-7" variant="ghost">
						<div className="space-y-5">
							<div className="text-[11px] uppercase tracking-[0.24em] text-white/38">
								{gallery.spotlightLabel}
							</div>
							<div className="marketing-panel-ink rounded-[1.7rem] bg-[linear-gradient(180deg,rgba(255,145,77,0.16),rgba(15,14,22,0.9)_44%,rgba(6,8,18,0.96)_100%)] p-5">
								<div className="flex min-h-[20rem] flex-col justify-between">
									<div className="flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-white/52">
										<span>{gallery.spotlightTopline}</span>
										<span>{gallery.spotlightMetric}</span>
									</div>
									<div className="space-y-4">
										<div className="text-3xl font-semibold tracking-tight text-white">
											{gallery.spotlightTitle}
										</div>
										<div className="max-w-md text-sm leading-relaxed text-white/68">
											{gallery.spotlightDescription}
										</div>
										<div className="grid gap-3">
											{gallery.spotlightPills.map((item) => (
												<div
													key={item}
													className="rounded-[1.1rem] border border-white/10 bg-black/18 px-4 py-3 text-sm font-medium text-white/70"
												>
													{item}
												</div>
											))}
										</div>
									</div>
								</div>
							</div>
						</div>
					</MarketingFrame>
				</div>
			</div>
		</MarketingSection>
	);
}
