"use client";

import { CreditCard, Music4, ShieldCheck, User } from "lucide-react";
import { usePathname } from "next/navigation";
import type React from "react";
import { Button } from "@/components/ui/Button";
import { NavHeader } from "@/components/ui/NavHeader";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";

export default function SettingsLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { logout } = useUser();
	const { copy } = useLanguage();
	const pathname = usePathname();

	const tabs = [
		{
			name: copy.settings.layout.tabs.profile,
			href: "/settings",
			icon: User,
			active: pathname === "/settings",
		},
		{
			name: copy.settings.layout.tabs.audio,
			href: "/settings/audio",
			icon: Music4,
			active: pathname === "/settings/audio",
		},
		{
			name: copy.settings.layout.tabs.billing,
			href: "/settings/pricing",
			icon: CreditCard,
			active: pathname === "/settings/pricing",
		},
		{
			name: copy.settings.layout.tabs.security,
			href: "/settings/security",
			icon: ShieldCheck,
			active: pathname === "/settings/security",
		},
	];

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={copy.settings.layout.title}
				subtitle={copy.settings.layout.subtitle}
				tabs={tabs}
				actions={
					<Button onClick={logout} variant="outline">
						{copy.settings.layout.logout}
					</Button>
				}
			/>

			<main className="flex-1 max-w-5xl w-full mx-auto p-6 animate-in fade-in duration-300">
				{children}
			</main>
		</div>
	);
}
