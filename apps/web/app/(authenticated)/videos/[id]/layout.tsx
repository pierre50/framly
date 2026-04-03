import type React from "react";
import { use } from "react";
import { NavHeader } from "@/components/ui/NavHeader";

export default function VideoLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title="Génération en cours"
				subtitle={`ID: ${id.slice(0, 8)}`}
			/>
			<main className="flex-1 max-w-5xl w-full mx-auto p-6">
				{children}
			</main>
		</div>
	);
}
