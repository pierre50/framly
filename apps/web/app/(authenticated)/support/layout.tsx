"use client";

import type React from "react";
import { NavHeader } from "@/components/ui/NavHeader";
import { useLanguage } from "@/context/LanguageContext";

export default function SupportLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { copy } = useLanguage();

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={copy.support.layout.title}
				subtitle={copy.support.layout.subtitle}
			/>

			<main className="flex-1 max-w-5xl w-full mx-auto p-6 animate-in fade-in duration-300">
				{children}
			</main>
		</div>
	);
}
