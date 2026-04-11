"use client";

import type React from "react";
import { useLanguage } from "@/context/LanguageContext";
import { NavHeader } from "@/components/ui/NavHeader";

export default function ProjectsLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { copy } = useLanguage();

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={copy.videos.list.title}
				subtitle={copy.videos.list.subtitle}
			/>
			<main className="flex-1 max-w-5xl w-full mx-auto p-6 animate-in fade-in duration-300">
				{children}
			</main>
		</div>
	);
}
