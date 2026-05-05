"use client";

import type { ProfileAudioTrack } from "@framly/shared";
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";

export function useProfileAudioTracks() {
	const [tracks, setTracks] = useState<ProfileAudioTrack[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isUploading, setIsUploading] = useState(false);
	const [deletingTrackId, setDeletingTrackId] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		setIsLoading(true);
		try {
			const response = await apiClient.get("/profiles/me/audio-tracks");
			setTracks(Array.isArray(response?.data) ? response.data : []);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		void refresh();
	}, [refresh]);

	const upload = useCallback(async (file: File) => {
		setIsUploading(true);
		try {
			const formData = new FormData();
			formData.append("file", file);
			const response = await apiClient.post(
				"/profiles/me/audio-tracks",
				formData,
				true,
			);
			const track = response?.data as ProfileAudioTrack | undefined;
			if (track) {
				setTracks((current) => [track, ...current]);
			}
			return track ?? null;
		} finally {
			setIsUploading(false);
		}
	}, []);

	const remove = useCallback(async (trackId: string) => {
		setDeletingTrackId(trackId);
		try {
			await apiClient.delete(`/profiles/me/audio-tracks/${trackId}`);
			setTracks((current) => current.filter((track) => track.id !== trackId));
		} finally {
			setDeletingTrackId(null);
		}
	}, []);

	return {
		tracks,
		isLoading,
		isUploading,
		deletingTrackId,
		refresh,
		upload,
		remove,
	};
}
