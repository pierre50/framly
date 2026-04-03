import { cn } from "@/lib/utils";
import { HeroBackground } from "./HeroBackground";

interface MarketingSectionProps {
	children: React.ReactNode;
	className?: string;
	id?: string;
	variant?: "white" | "slate" | "dark" | "gradient" | "hero";
	containerSize?: "6xl" | "7xl" | "full";
}

export function MarketingSection({
	children,
	className,
	id,
	variant = "white",
	containerSize = "6xl",
}: MarketingSectionProps) {
	const backgrounds = {
		white: "bg-white",
		slate: "bg-background border-y border-slate-50/50",
		dark: "bg-secondary text-white",
		gradient:
			"bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/5 via-slate-50 to-white",
		hero: "relative",
	};

	const sizes = {
		"6xl": "max-w-6xl",
		"7xl": "max-w-7xl",
		full: "max-w-full",
	};

	return (
		<section
			id={id}
			className={cn("py-24 px-6 scroll-mt-20", backgrounds[variant], className)}
		>
			{variant === "hero" && <HeroBackground />}
			<div className={cn("mx-auto relative", sizes[containerSize])}>
				{children}
			</div>
		</section>
	);
}
