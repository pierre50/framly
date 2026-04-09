"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

interface PreviewAudioResult {
	audioDurationSeconds: number;
	id: string;
	audioUrl: string;
	narration: string;
	narrationFitAttempts: number;
	narrationFitStatus: "ok" | "too_short" | "too_long";
}

export function usePreviewAudio(videoId: string) {
	const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set());

	async function generateAudio(
		scenes: { duration: 5 | 7 | 10; id: string; narration: string }[],
	): Promise<PreviewAudioResult[] | null> {
		const ids = scenes.map((s) => s.id);
		setGeneratingIds((prev) => new Set([...prev, ...ids]));

		try {
			const response = await apiClient.post(`/projects/${videoId}/preview-audio`, {
				scenes,
			});
			return response.data as PreviewAudioResult[];
		} catch {
			toast.error("Impossible de générer la voix. Réessaie.");
			return null;
		} finally {
			setGeneratingIds((prev) => {
				const next = new Set(prev);
				for (const id of ids) next.delete(id);
				return next;
			});
		}
	}

	return { generateAudio, generatingIds };
}
