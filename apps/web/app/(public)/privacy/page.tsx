import { webCopy } from "@framly/shared";
import type { Metadata } from "next";
import { PrivacyContent } from "./PrivacyContent";

export const metadata: Metadata = {
	title: webCopy.public.privacy.metadataTitle,
	alternates: {
		canonical: "https://www.framly.fr/privacy",
	},
};

export default function PrivacyPage() {
	return <PrivacyContent />;
}
