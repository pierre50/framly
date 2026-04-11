"use client";

import type React from "react";
import { NewProjectButton } from "@/components/dashboard/NewProjectButton";
import { NavHeader } from "@/components/ui/NavHeader";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";

export default function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { copy } = useLanguage();
	const { profile } = useUser();

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={copy.authenticatedLayout.header.title}
				subtitle={`${copy.authenticatedLayout.header.welcomePrefix} ${profile?.firstName || copy.authenticatedLayout.header.defaultUser}`}
				actions={
					<div className="flex items-center gap-3">
						<NewProjectButton />
					</div>
				}
			/>

			<main className="flex-1 max-w-5xl w-full mx-auto p-6 animate-in fade-in duration-300">
				{children}
			</main>
		</div>
	);
}
