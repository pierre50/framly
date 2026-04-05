import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "FAQ | Framly",
	description:
		"Questions fréquentes sur Framly, le studio vidéo IA pour créer des vidéos courtes à partir d'un prompt.",
	alternates: {
		canonical: "https://www.framly.fr/faq",
	},
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
	return children;
}
