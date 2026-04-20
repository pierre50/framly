import { webCopy } from "@framly/shared";
import type { Metadata } from "next";
import { MentionsContent } from "./MentionsContent";

export const metadata: Metadata = {
	title: webCopy.public.mentions.metadataTitle,
	description:
		"Mentions légales, informations d'édition et hébergement du site Framly.",
	alternates: {
		canonical: "https://www.framly.fr/mentions",
	},
};

export default function MentionsLegalesPage() {
	return <MentionsContent />;
}
