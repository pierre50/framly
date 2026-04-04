"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

interface PreviewAudioResult {
	id: string;
	audioUrl: string;
}

export function usePreviewAudio() {
	const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set());

	async function generateAudio(
		scenes: { id: string; narration: string }[],
	): Promise<PreviewAudioResult[] | null> {
		const ids = scenes.map((s) => s.id);
		setGeneratingIds((prev) => new Set([...prev, ...ids]));

		try {
			const response = await apiClient.post("/videos/preview-audio", { scenes });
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
