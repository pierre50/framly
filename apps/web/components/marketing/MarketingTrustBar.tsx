import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "./MarketingTypography";

const TRUST_ITEMS = [
	"Prompt vers scenes structurees",
	"Voix off par scene",
	"Generation image + video",
	"Assemblage final en MP4",
];

export function MarketingTrustBar() {
	return (
		<MarketingSection variant="slate" className="py-14">
			<div className="flex flex-col items-center gap-8">
				<MarketingTypography variant="body" color="muted" className="text-sm">
					Un workflow video complet, pense pour aller du concept au rendu final
				</MarketingTypography>

				<div className="flex flex-wrap justify-center gap-3 md:gap-4">
					{TRUST_ITEMS.map((item) => (
						<div
							key={item}
							className="rounded-full border border-border bg-surface/75 px-5 py-3 text-sm font-semibold text-foreground/85 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.75)]"
						>
							{item}
						</div>
					))}
				</div>
			</div>
		</MarketingSection>
	);
}
