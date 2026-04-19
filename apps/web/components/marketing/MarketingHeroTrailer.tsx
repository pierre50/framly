"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { MARKETING_SAMPLE_VIDEO_URLS } from "./marketingDemo";

const TRAILER_INTERVAL_MS = 2800;

export function MarketingHeroTrailer() {
	const { copy } = useLanguage();
	const trailer = copy.marketing.hero.trailer;
	const [activeIndex, setActiveIndex] = useState(0);

	useEffect(() => {
		const timer = window.setInterval(() => {
			setActiveIndex((current) => (current + 1) % trailer.slides.length);
		}, TRAILER_INTERVAL_MS);

		return () => window.clearInterval(timer);
	}, [trailer.slides.length]);

	return (
		<div className="marketing-reveal marketing-delay-3 relative w-full max-w-[30rem] lg:justify-self-end">
			<div className="pointer-events-none absolute inset-x-12 top-10 h-32 rounded-full bg-[rgba(255,140,84,0.14)] blur-[80px]" />

			<div className="relative overflow-hidden rounded-[2.2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-4 shadow-[0_36px_90px_-46px_rgba(0,0,0,0.95)] backdrop-blur-xl">
				<div className="relative overflow-hidden rounded-[1.7rem] border border-white/10 bg-black/24">
					<div className="relative aspect-[4/5] overflow-hidden">
						{trailer.slides.map((slide, index) => (
							<video
								key={slide.title}
								className={cn(
									"absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
									activeIndex === index ? "opacity-100" : "opacity-0",
								)}
								src={MARKETING_SAMPLE_VIDEO_URLS[index] ?? MARKETING_SAMPLE_VIDEO_URLS[0]}
								autoPlay
								loop
								muted
								playsInline
								preload="metadata"
								aria-label={slide.title}
							/>
						))}

						<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.06)_0%,rgba(0,0,0,0)_24%,rgba(8,10,18,0.2)_52%,rgba(8,10,18,0.92)_100%)]" />

						<div className="absolute inset-x-4 top-4 flex items-center justify-between">
							<Badge variant="outline" className="rounded-full border-white/12 bg-black/18 text-white/76">
								{trailer.badge}
							</Badge>
							<div className="rounded-full border border-white/12 bg-black/18 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
								{trailer.format}
							</div>
						</div>

						<div className="absolute inset-x-4 bottom-4 space-y-4">
							<div className="rounded-[1.4rem] border border-white/10 bg-black/26 p-4 backdrop-blur-md">
								<div className="text-[11px] uppercase tracking-[0.22em] text-white/46">
									{trailer.eyebrow}
								</div>
								<div className="mt-3 min-h-[4.75rem] text-2xl font-black leading-[1.02] tracking-[-0.04em] text-white">
									{trailer.slides[activeIndex]?.title}
								</div>
								<div className="mt-3 max-w-[18rem] text-sm leading-relaxed text-white/68">
									{trailer.slides[activeIndex]?.description}
								</div>
							</div>

							<div className="flex items-center gap-2">
								{trailer.slides.map((slide, index) => (
									<div
										key={slide.title}
										className={cn(
											"h-1.5 rounded-full transition-all duration-500",
											activeIndex === index ? "w-10 bg-white/78" : "w-4 bg-white/24",
										)}
									/>
								))}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
