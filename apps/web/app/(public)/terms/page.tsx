import { webCopy } from "@framly/shared";
import type { Metadata } from "next";
import { TermsContent } from "./TermsContent";

export const metadata: Metadata = {
	title: webCopy.public.terms.metadataTitle,
	alternates: {
		canonical: "https://www.framly.fr/terms",
	},
};

export default function TermsPage() {
	return <TermsContent />;
}
