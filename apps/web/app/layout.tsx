import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/Sonner";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import { AuthGuard } from "@/components/auth/AuthGuard";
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
	title: "FramlyExpertise et Comparaison de Devis Travaux",
	description:
		"Analysez, comparez et estimez vos devis de travaux grâce à l'IA. Obtenez un chiffrage précis et évitez les mauvaises surprises pour vos projets de rénovation.",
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
		<html lang="fr" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable}`}
				suppressHydrationWarning
			>
				<Analytics />
				<UserProvider>
					<AuthGuard>{children}</AuthGuard>
				</UserProvider>
				<Toaster position="top-right" richColors />
			</body>
		</html>
	);
}
