"use client";

import { Badge } from "@/components/ui/Badge";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

const showcaseGradients = [
	"from-primary/30 via-primary/10 to-transparent",
	"from-brand-strong/26 via-brand-strong/8 to-transparent",
	"from-white/18 via-white/6 to-transparent",
];

export const HeroBackground = () => {
	const { copy } = useLanguage();
	const showcaseItems = copy.marketing.hero.showcase.items;

	return (
		<div className="absolute inset-0 -z-10 overflow-hidden">
			<div
				className="absolute inset-0"
				style={{
					background:
						"radial-gradient(circle at 50% 0%, rgba(255,0,122,0.16) 0%, rgba(255,0,122,0) 28%), radial-gradient(circle at 84% 18%, rgba(41,245,255,0.08) 0%, rgba(41,245,255,0) 24%), linear-gradient(180deg, rgba(9,12,24,0.02) 0%, rgba(9,12,24,0.5) 74%, rgba(9,12,24,0.86) 100%)",
				}}
			/>
			<div className="marketing-grid absolute inset-x-0 top-0 h-[620px] opacity-14" />
			<div className="absolute left-1/2 top-32 h-52 w-[46rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px] marketing-shimmer" />
			<div className="marketing-sweep absolute inset-x-[18%] top-24 h-64 rounded-full bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.05),transparent)] blur-3xl" />
			<div className="absolute left-1/2 bottom-[-4rem] h-44 w-[48rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[90px]" />

			<div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[16vw] min-w-[6rem] overflow-hidden opacity-42 xl:block">
				<div className="marketing-ticker flex flex-col gap-4 px-3 pt-24">
					{[0, 1].map((row) => (
						<div key={row} className="flex flex-col gap-4">
							{showcaseItems.map((item, index) => (
								<div
									key={`${row}-${item.title}`}
									className="overflow-hidden rounded-[1.6rem] border border-white/6 bg-black/18 shadow-[0_24px_60px_-34px_rgba(0,0,0,0.9)] backdrop-blur-sm"
								>
									<div className={`aspect-[9/16] bg-gradient-to-b ${showcaseGradients[index]} relative`}>
										<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0)_32%)]" />
										<div className="absolute inset-x-3 top-3 h-20 rounded-[1rem] border border-white/8 bg-black/18" />
										<div className="absolute inset-x-3 bottom-3 space-y-2">
											<div className="h-3 w-20 rounded-full bg-white/22" />
											<div className="h-2 w-full rounded-full bg-white/10" />
											<div className="h-2 w-3/4 rounded-full bg-white/8" />
										</div>
									</div>
								</div>
							))}
						</div>
					))}
				</div>
			</div>

			<div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[16vw] min-w-[6rem] overflow-hidden opacity-42 xl:block">
				<div
					className="marketing-ticker flex flex-col gap-4 px-3 pt-32"
					style={{ animationDirection: "reverse" }}
				>
					{[0, 1].map((row) => (
						<div key={row} className="flex flex-col gap-4">
							{showcaseItems.map((item, index) => (
								<div
									key={`${row}-${item.title}`}
									className="overflow-hidden rounded-[1.6rem] border border-white/6 bg-black/18 shadow-[0_24px_60px_-34px_rgba(0,0,0,0.9)] backdrop-blur-sm"
								>
									<div className={`aspect-[9/16] bg-gradient-to-b ${showcaseGradients[(index + 1) % showcaseGradients.length]} relative`}>
										<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0)_32%)]" />
										<div className="absolute inset-x-3 top-3 h-16 rounded-[1rem] border border-white/8 bg-black/18" />
										<div className="absolute inset-x-3 bottom-3 space-y-2">
											<div className="h-3 w-16 rounded-full bg-white/22" />
											<div className="h-2 w-full rounded-full bg-white/10" />
											<div className="h-2 w-2/3 rounded-full bg-white/8" />
										</div>
									</div>
								</div>
							))}
						</div>
					))}
				</div>
			</div>

			<div className="pointer-events-none absolute inset-x-0 top-24 hidden lg:block">
				<div className="relative mx-auto h-[34rem] max-w-7xl">
					{showcaseItems.map((item, index) => {
						const positions = [
							"-left-2 top-10 rotate-[-14deg]",
							"left-1/2 top-0 -translate-x-1/2",
							"-right-2 top-16 rotate-[14deg]",
						];
						const widths = ["w-[10.5rem]", "w-[13rem]", "w-[10.5rem]"];
						const extra = index === 1 ? "shadow-[0_40px_90px_-30px_rgba(0,0,0,0.85)]" : "shadow-[0_30px_70px_-34px_rgba(0,0,0,0.82)]";
						return (
							<div
								key={item.title}
								className={`marketing-float absolute ${positions[index]} ${widths[index]} ${index === 1 ? "z-20" : "z-10 opacity-80"}`}
								style={{ animationDelay: `${index * 0.9}s` }}
							>
								<div className={`overflow-hidden rounded-[2rem] border border-white/8 bg-panel/68 backdrop-blur-md ${extra}`}>
									<div className={`aspect-[9/16] bg-gradient-to-b ${showcaseGradients[index]} relative`}>
										<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0)_38%)]" />
										<div className="absolute inset-x-4 top-4 flex items-center justify-between">
											<Badge variant="outline" className="rounded-full border-white/10 bg-black/16 text-[10px] text-white/70">
												{copy.marketing.hero.showcase.label}
											</Badge>
											<div className="h-8 w-8 rounded-full border border-white/12 bg-black/20" />
										</div>
										<div className="absolute inset-x-4 bottom-4 space-y-3">
											<div className="rounded-[1.4rem] border border-white/10 bg-black/30 p-4">
												<Typography variant="p" className="font-semibold text-white">
													{item.title}
												</Typography>
												<Typography variant="sm" className="mt-2 text-white/68">
													{item.subtitle}
												</Typography>
											</div>
											<div className="grid grid-cols-3 gap-2">
												<div className="h-2 rounded-full bg-white/18" />
												<div className="h-2 rounded-full bg-white/10" />
												<div className="h-2 rounded-full bg-white/10" />
											</div>
										</div>
									</div>
								</div>
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
};
