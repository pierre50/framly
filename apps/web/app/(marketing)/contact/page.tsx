import type { Metadata } from "next";
import { MarketingContact } from "@/components/marketing/MarketingContact";
import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";

export const metadata: Metadata = {
	title: "Contact | Framly",
	description:
		"Contactez l'equipe Framly pour toute question sur le studio video, le produit ou votre compte.",
	alternates: {
		canonical: "https://www.framly.fr/contact",
	},
};

export default function ContactPage() {
	return (
		<MarketingSection variant="hero" id="contact">
			<div className="text-center mb-20 space-y-6">
				<MarketingTypography variant="hero">
					Une question sur <br />
					<span className="text-primary">votre studio video ?</span>
				</MarketingTypography>
				<MarketingTypography variant="body" className="max-w-2xl mx-auto">
					Produit, pricing, feedback, support ou partenariat: ecrivez-nous et
					on vous repond avec le bon contexte.
				</MarketingTypography>
			</div>

			<MarketingContact />
		</MarketingSection>
	);
}
