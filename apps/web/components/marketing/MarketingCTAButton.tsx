"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";

export function MarketingCTAButton() {
	const { copy } = useLanguage();

	return (
		<Link href="/login?mode=signup">
			<Button
				size="lg"
				className="h-16 bg-primary px-12 text-xl font-extrabold text-primary-foreground shadow-[0_24px_48px_-16px_rgba(255,0,122,0.45)] transition-all hover:scale-105 hover:bg-primary/90 active:scale-95"
			>
				{copy.marketing.heroInteractive.primaryCta}
			</Button>
		</Link>
	);
}
