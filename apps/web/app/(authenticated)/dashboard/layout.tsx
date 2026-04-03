"use client";

import type React from "react";
import { NewVideoButton } from "@/components/dashboard/NewVideoButton";
import { NavHeader } from "@/components/ui/NavHeader";
import { useUser } from "@/context/UserContext";

export default function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { profile } = useUser();

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title="Tableau de Bord"
				subtitle={`Bienvenue, ${profile?.firstName || "Expert"}`}
				actions={
					<div className="flex items-center gap-3">
						<NewVideoButton />
					</div>
				}
			/>

			<main className="flex-1 max-w-5xl w-full mx-auto p-6 animate-in fade-in duration-300">
				{children}
			</main>
		</div>
	);
}
