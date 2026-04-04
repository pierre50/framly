"use client";

import type React from "react";
import { use, useEffect, useState } from "react";
import { NavHeader } from "@/components/ui/NavHeader";
import { apiClient } from "@/lib/api-client";

export default function VideoLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const [title, setTitle] = useState<string | null>(null);

	useEffect(() => {
		apiClient.get(`/videos/${id}`).then((res) => {
			const prompt: string = res?.data?.prompt;
			if (prompt) setTitle(prompt);
		}).catch(() => {});
	}, [id]);

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={title ?? "Génération en cours"}
				subtitle={`ID: ${id.slice(0, 8)}`}
			/>
			<main className="flex-1 max-w-5xl w-full mx-auto p-6">
				{children}
			</main>
		</div>
	);
}
