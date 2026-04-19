"use client";

export const HeroBackground = () => {
	return (
		<div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
			<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,11,19,0.02)_0%,rgba(9,11,19,0.38)_54%,rgba(9,11,19,0.92)_100%)]" />
			<div className="absolute inset-x-0 top-0 h-[36rem] bg-[radial-gradient(circle_at_top,rgba(255,118,78,0.18),transparent_34%)]" />
			<div className="absolute right-[8%] top-18 h-64 w-64 rounded-full bg-[rgba(255,176,122,0.12)] blur-[110px]" />
			<div className="absolute left-[10%] top-34 h-72 w-72 rounded-full bg-[rgba(255,114,76,0.16)] blur-[130px]" />
			<div className="marketing-grid absolute inset-x-0 top-0 h-[34rem] opacity-[0.08]" />
			<div className="absolute left-1/2 top-20 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full border border-white/6 opacity-45 marketing-orbit" />
			<div className="absolute inset-x-[20%] top-36 h-40 rounded-full bg-[linear-gradient(90deg,transparent,rgba(255,220,190,0.08),transparent)] blur-3xl marketing-sweep" />
		</div>
	);
};
