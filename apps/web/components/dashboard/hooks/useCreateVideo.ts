"use client";

import type { CreateVideoBody, VideoListItem } from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useVideos } from "@/context/VideosContext";
import { apiClient } from "@/lib/api-client";

export const useCreateVideo = () => {
	const router = useRouter();
	const { setVideos } = useVideos();

	const [isCreating, setIsCreating] = useState(false);

	const createVideo = async (
		payload: CreateVideoBody,
		options?: { redirectSuffix?: string },
	) => {
		setIsCreating(true);
		try {
			const response = await apiClient.post("/videos", payload as unknown as Record<string, unknown>);
			const newVideo: VideoListItem = response.data;

			setVideos((prev: VideoListItem[]) => [newVideo, ...prev]);
			router.push(`/videos/${newVideo.id}${options?.redirectSuffix ?? ""}`);

			return newVideo;
		} catch (error) {
			console.error("Erreur création vidéo:", error);
			toast.error("Impossible de lancer la génération.");
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	return { createVideo, isCreating };
};
