"use client";

import type React from "react";
import { use, useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { NavHeader } from "@/components/ui/NavHeader";
import { VideoFavoriteButton } from "@/components/videos/VideoFavoriteButton";
import { apiClient } from "@/lib/api-client";

export default function VideoLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const [title, setTitle] = useState<string | null>(null);
	const [isFavorite, setIsFavorite] = useState(false);

	useEffect(() => {
		apiClient
			.get(`/videos/${id}`)
			.then((res) => {
				const prompt: string = res?.data?.prompt;
				const favorite = Boolean(res?.data?.isFavorite);
				if (prompt) setTitle(prompt);
				setIsFavorite(favorite);
			})
			.catch(() => {});
	}, [id]);

	return (
		<div className="flex flex-col min-h-screen bg-background">
			<NavHeader
				title={title ?? copy.videos.detail.generatingTitle}
				subtitle={`${copy.videos.detail.idPrefix} ${id.slice(0, 8)}`}
				actions={
					<VideoFavoriteButton
						videoId={id}
						isFavorite={isFavorite}
						onChange={setIsFavorite}
					/>
				}
			/>
			<main className="flex-1 max-w-5xl w-full mx-auto p-6">{children}</main>
		</div>
	);
}
