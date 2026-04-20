import type { Metadata } from "next";
import { MarketingContactPageContent } from "@/components/marketing/MarketingContactPageContent";

export const metadata: Metadata = {
	title: "Contact | Framly",
	description:
		"Contactez l'équipe Framly pour toute question sur le studio vidéo, les offres ou votre compte.",
	alternates: {
		canonical: "https://www.framly.fr/contact",
	},
	openGraph: {
		title: "Contact | Framly",
		description:
			"Produit, support, pricing ou partenariat: contactez l'équipe Framly avec le bon contexte.",
		url: "https://www.framly.fr/contact",
	},
};

export default function ContactPage() {
	return <MarketingContactPageContent />;
}
