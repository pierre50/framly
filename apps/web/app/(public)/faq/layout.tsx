import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "FAQ | Framly",
	description:
		"Questions fréquentes sur Framly — analyse de devis, tarifs, confidentialité et plus.",
	alternates: {
		canonical: "https://www.framly.fr/faq",
	},
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
	return children;
}
