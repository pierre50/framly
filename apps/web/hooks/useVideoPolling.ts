"use client";

import { getWebCopy, type Video } from "@framly/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { apiClient } from "@/lib/api-client";

const POLL_INTERVAL = 2000;

function isTerminal(video: Video): boolean {
	if (video.status === "done" || video.status === "error") return true;

	if (
		video.scenes.length > 0 &&
		video.scenes.every((s) => s.status === "error")
	) {
		return true;
	}

	const hasActiveSceneGeneration = video.scenes.some(
		(s) =>
			s.status === "generating_audio" ||
			s.status === "generating_image" ||
			s.status === "generating_video",
	);

	if (hasActiveSceneGeneration) return false;

	return ![
		"generating_audio",
		"generating_images",
		"generating_videos",
		"assembling",
	].includes(video.status);
}

export function useVideoPolling(videoId: string) {
	const [video, setVideo] = useState<Video | null>(null);
	const [error, setError] = useState<string | null>(null);
	const timeoutRef = useRef<NodeJS.Timeout | null>(null);
	const cancelledRef = useRef(false);
	const { language } = useLanguage();
	const copy = getWebCopy(language);
	const { setVideos } = useProjects();

	const fetchVideo = useCallback(
		async (shouldContinuePolling: boolean) => {
			try {
				const res = await apiClient.get(`/projects/${videoId}`);
				const fetched: Video = res.data;

				if (cancelledRef.current) return;
				setError(null);
				setVideo(fetched);

				// Sync status into the videos list context
				setVideos((prev) =>
					prev.map((v) =>
						v.id === fetched.id
							? {
									...v,
									title: fetched.title,
									status: fetched.status,
									isFavorite: fetched.isFavorite,
									isArchived: fetched.isArchived,
									archivedAt: fetched.archivedAt,
									updatedAt: fetched.updatedAt,
									finalVideoUrl: fetched.finalVideoUrl,
								}
							: v,
					),
				);

				if (shouldContinuePolling && !isTerminal(fetched)) {
					timeoutRef.current = setTimeout(() => {
						void fetchVideo(true);
					}, POLL_INTERVAL);
				}
			} catch (err) {
				if (cancelledRef.current) return;
				setError(
					err instanceof Error
						? err.message
						: copy.app.hooks.videoPolling.networkError,
				);
				if (shouldContinuePolling) {
					timeoutRef.current = setTimeout(() => {
						void fetchVideo(true);
					}, POLL_INTERVAL * 2);
				}
			}
		},
		[copy.app.hooks.videoPolling.networkError, videoId, setVideos],
	);

	const poll = useCallback(async () => {
		await fetchVideo(true);
	}, [fetchVideo]);

	const refresh = useCallback(async () => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		await fetchVideo(false);
	}, [fetchVideo]);

	useEffect(() => {
		cancelledRef.current = false;
		poll();

		return () => {
			cancelledRef.current = true;
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
		};
	}, [poll]);

	const triggerPoll = useCallback(() => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		cancelledRef.current = false;
		poll();
	}, [poll]);

	return { video, error, triggerPoll, refresh };
}
