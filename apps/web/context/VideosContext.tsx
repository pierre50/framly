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
	setVideos: Dispatch<SetStateAction<VideoListItem[]>>;
	loading: boolean;
	refreshVideos: () => Promise<void>;
	deleteVideo: (id: string) => Promise<void>;
}

export const fallbackVideosContext: VideosContextType = {
	videos: [],
	activeVideos: [],
	setVideos: () => {},
	loading: false,
	refreshVideos: async () => {},
	deleteVideo: async () => {},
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
		() => videos.filter((v) => v.status !== "done" || v.status === "error"),
		[videos],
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
				setVideos,
				loading,
				refreshVideos,
				deleteVideo,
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
