"use client";

import type { Video } from "@framly/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useVideos } from "@/context/VideosContext";
import { apiClient } from "@/lib/api-client";

const POLL_INTERVAL = 2000;

function isTerminal(video: Video): boolean {
	if (video.status === "done" || video.status === "error") return true;
	// All scenes errored out — nothing left to wait for
	if (
		video.scenes.length > 0 &&
		video.scenes.every((s) => s.status === "error")
	)
		return true;
	// Keep polling while any scene is actively regenerating
	if (
		video.scenes.some(
			(s) => s.status === "generating_audio" || s.status === "generating_image",
		)
	)
		return false;
	if (video.status === "audio_ready") {
		return video.scenes.every((s) => s.audioUrl || s.status === "error");
	}
	if (video.status === "images_ready") {
		return video.scenes.every((s) => s.imageUrl || s.status === "error");
	}
	if (video.status === "videos_ready") {
		return video.scenes.every(
			(s) => s.videoUrl || s.status === "error" || !s.imageUrl,
		);
	}
	return false;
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
