"use client";

import { useLanguage } from "@/context/LanguageContext";
import { MarketingContact } from "./MarketingContact";
import { MarketingPublicPageShell } from "./MarketingPublicPageShell";

export function MarketingContactPageContent() {
	const { copy } = useLanguage();
	const pageCopy = copy.marketing.contact.page;

	return (
		<MarketingPublicPageShell
			eyebrow={copy.marketing.contact.title}
			title={
				<>
					{pageCopy.titleStart} <br className="md:hidden" />
					<span className="text-primary">{pageCopy.titleHighlight}</span>
				</>
			}
			description={pageCopy.description}
			className="pb-12 md:pb-16"
		>
			<MarketingContact />
		</MarketingPublicPageShell>
	);
}
