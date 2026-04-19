import type { Metadata } from "next";
import { MarketingContactPageContent } from "@/components/marketing/MarketingContactPageContent";

export const metadata: Metadata = {
	title: "Contact | Framly",
	description:
		"Contactez l'équipe Framly pour toute question sur le studio vidéo, le produit ou votre compte.",
	alternates: {
		canonical: "https://www.framly.fr/contact",
	},
};

export default function ContactPage() {
	return <MarketingContactPageContent />;
}
