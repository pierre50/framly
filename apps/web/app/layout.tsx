import type { Metadata } from "next";
import { webCopy } from "@framly/shared";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/Sonner";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { LanguageProvider } from "@/context/LanguageContext";
import { UserProvider } from "@/context/UserContext";

const geistSans = localFont({
	src: "./fonts/GeistVF.woff",
	variable: "--font-geist-sans",
});
const geistMono = localFont({
	src: "./fonts/GeistMonoVF.woff",
	variable: "--font-geist-mono",
});

export const metadata: Metadata = {
	metadataBase: new URL("https://www.framly.fr"),
	title: webCopy.app.metadata.title,
	description: webCopy.app.metadata.description,
	openGraph: {
		title: webCopy.app.metadata.title,
		description: webCopy.app.metadata.description,
		url: "https://www.framly.fr",
		siteName: "Framly",
		locale: "fr_FR",
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: webCopy.app.metadata.title,
		description: webCopy.app.metadata.description,
	},
	icons: {
		icon: "/favicon.svg",
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="fr" className="dark" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable}`}
				suppressHydrationWarning
			>
				<Analytics />
				<UserProvider>
					<LanguageProvider>
						<AuthGuard>{children}</AuthGuard>
					</LanguageProvider>
				</UserProvider>
				<Toaster position="top-right" richColors />
			</body>
		</html>
	);
}
