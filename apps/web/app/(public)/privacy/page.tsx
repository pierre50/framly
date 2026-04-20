import { webCopy } from "@framly/shared";
import type { Metadata } from "next";
import { PrivacyContent } from "./PrivacyContent";

export const metadata: Metadata = {
	title: webCopy.public.privacy.metadataTitle,
	description:
		"Politique de confidentialité de Framly: collecte, usage, conservation et droits liés à vos données.",
	alternates: {
		canonical: "https://www.framly.fr/privacy",
	},
};

export default function PrivacyPage() {
	return <PrivacyContent />;
}
