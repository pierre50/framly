"use client";

import type { Video } from "@framly/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useVideos } from "@/context/VideosContext";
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
	const { setVideos } = useVideos();

	const poll = useCallback(async () => {
		try {
			const res = await apiClient.get(`/videos/${videoId}`);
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
								status: fetched.status,
								updatedAt: fetched.updatedAt,
								finalVideoUrl: fetched.finalVideoUrl,
							}
						: v,
				),
			);

			if (!isTerminal(fetched)) {
				timeoutRef.current = setTimeout(poll, POLL_INTERVAL);
			}
		} catch (err) {
			if (cancelledRef.current) return;
			setError(err instanceof Error ? err.message : "Erreur réseau");
			// retry even on error
			timeoutRef.current = setTimeout(poll, POLL_INTERVAL * 2);
		}
	}, [videoId, setVideos]);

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

	return { video, error, triggerPoll };
}
