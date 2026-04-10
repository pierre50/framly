"use client";

import type {
	GenerateStoryboardBody,
	StoryboardSceneBrief,
} from "@framly/shared";
import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

export const useGenerateStoryboard = () => {
	const [isGeneratingStoryboard, setIsGeneratingStoryboard] = useState(false);

	const generateStoryboard = async (
		payload: GenerateStoryboardBody,
	): Promise<
		{ scenes: StoryboardSceneBrief[]; traceGroupId?: string } | null
	> => {
		setIsGeneratingStoryboard(true);
		try {
			const response = await apiClient.post(
				"/projects/storyboard/propose",
				payload as unknown as Record<string, unknown>,
			);
			return {
				scenes: response.data.scenes as StoryboardSceneBrief[],
				traceGroupId: response.data.traceGroupId as string | undefined,
			};
		} catch (error) {
			console.error("Erreur génération storyboard:", error);
			toast.error("Impossible de proposer un storyboard. Réessaie.");
			return null;
		} finally {
			setIsGeneratingStoryboard(false);
		}
	};

	return { generateStoryboard, isGeneratingStoryboard };
};
