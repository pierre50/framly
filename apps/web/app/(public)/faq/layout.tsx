import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "FAQ | Framly",
	description:
		"Questions fréquentes sur Framly, le studio vidéo pour créer des vidéos courtes à partir d'un prompt.",
	alternates: {
		canonical: "https://www.framly.fr/faq",
	},
	openGraph: {
		title: "FAQ | Framly",
		description:
			"Réponses sur le workflow, les crédits, les vidéos test et le studio vidéo Framly.",
		url: "https://www.framly.fr/faq",
	},
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
	return children;
}
