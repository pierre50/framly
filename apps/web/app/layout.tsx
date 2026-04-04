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
	title: "Framly | Studio de videos courtes generees par IA",
	description:
		"Creez des videos courtes a partir d'un simple prompt. Framly genere les scenes, la voix off, les images, les clips et l'assemblage final.",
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
					<AuthGuard>{children}</AuthGuard>
				</UserProvider>
				<Toaster position="top-right" richColors />
			</body>
		</html>
	);
}
