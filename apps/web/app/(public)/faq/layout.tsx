import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "FAQ | Framly",
	description:
		"Questions frequentes sur Framly, le studio video IA pour creer des videos courtes a partir d'un prompt.",
	alternates: {
		canonical: "https://www.framly.fr/faq",
	},
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
	return children;
}
