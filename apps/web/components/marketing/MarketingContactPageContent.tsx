"use client";

import { useLanguage } from "@/context/LanguageContext";
import { MarketingContact } from "./MarketingContact";
import { MarketingSection } from "./MarketingSection";
import { MarketingSectionHeader } from "./MarketingSectionHeader";

export function MarketingContactPageContent() {
	const { copy } = useLanguage();
	const pageCopy = copy.marketing.contact.page;

	return (
		<MarketingSection variant="hero" id="contact">
			<MarketingSectionHeader
				align="center"
				className="mb-20"
				title={
					<>
						{pageCopy.titleStart} <br />
						<span className="text-primary">{pageCopy.titleHighlight}</span>
					</>
				}
				description={pageCopy.description}
			/>

			<MarketingContact />
		</MarketingSection>
	);
}
