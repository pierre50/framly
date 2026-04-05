"use client";

import type { VideoListItem } from "@framly/shared";
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { useUser } from "./UserContext";

interface VideosContextType {
	videos: VideoListItem[];
	activeVideos: VideoListItem[];
	favoriteVideos: VideoListItem[];
	setVideos: Dispatch<SetStateAction<VideoListItem[]>>;
	loading: boolean;
	refreshVideos: () => Promise<void>;
	deleteVideo: (id: string) => Promise<void>;
	toggleFavorite: (id: string, isFavorite: boolean) => Promise<void>;
}

export const fallbackVideosContext: VideosContextType = {
	videos: [],
	activeVideos: [],
	favoriteVideos: [],
	setVideos: () => {},
	loading: false,
	refreshVideos: async () => {},
	deleteVideo: async () => {},
	toggleFavorite: async () => {},
};

const VideosContext = createContext<VideosContextType | undefined>(undefined);

export function VideosProvider({ children }: { children: ReactNode }) {
	const [videos, setVideos] = useState<VideoListItem[]>([]);
	const [loading, setLoading] = useState(false);
	const { profile } = useUser();

	const deleteVideo = useCallback(async (id: string) => {
		try {
			await apiClient.delete(`/videos/${id}`);
			setVideos((prev) => prev.filter((v) => v.id !== id));
			toast.success("Vidéo supprimée");
		} catch {
			toast.error("Échec de la suppression");
		}
	}, []);

	const refreshVideos = useCallback(async () => {
		setLoading(true);
		try {
			const res = await apiClient.get("/videos");
			setVideos(res.data || []);
		} catch (err) {
			console.error("Erreur lors du fetch des vidéos", err);
		} finally {
			setLoading(false);
		}
	}, []);

	const activeVideos = useMemo(
		() => videos.filter((v) => v.status !== "done" && v.status !== "error"),
		[videos],
	);

	const favoriteVideos = useMemo(
		() => videos.filter((video) => video.isFavorite),
		[videos],
	);

	const toggleFavorite = useCallback(
		async (id: string, isFavorite: boolean) => {
			setVideos((prev) =>
				prev.map((video) =>
					video.id === id
						? {
								...video,
								isFavorite,
								updatedAt: new Date().toISOString(),
							}
						: video,
				),
			);

			try {
				await apiClient.patch(`/videos/${id}/favorite`, { isFavorite });
			} catch (error) {
				setVideos((prev) =>
					prev.map((video) =>
						video.id === id ? { ...video, isFavorite: !isFavorite } : video,
					),
				);
				toast.error("Impossible de mettre à jour le favori");
				throw error;
			}
		},
		[],
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies: re-fetch when user changes
	useEffect(() => {
		refreshVideos();
	}, [profile?.id]);

	return (
		<VideosContext.Provider
			value={{
				videos,
				activeVideos,
				favoriteVideos,
				setVideos,
				loading,
				refreshVideos,
				deleteVideo,
				toggleFavorite,
			}}
		>
			{children}
		</VideosContext.Provider>
	);
}

export function useVideos() {
	const context = useContext(VideosContext);
	if (!context) {
		return fallbackVideosContext;
	}
	return context;
}
