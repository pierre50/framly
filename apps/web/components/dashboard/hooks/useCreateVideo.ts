"use client";

import type {
	CreateStoryboardProjectBody,
	CreateVideoBody,
	DecomposedScene,
	DecomposeVideoBody,
	VideoListItem,
} from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useProjects } from "@/context/ProjectsContext";
import { apiClient } from "@/lib/api-client";

export const useCreateVideo = () => {
	const router = useRouter();
	const { setVideos } = useProjects();

	const [isCreating, setIsCreating] = useState(false);

	const createVideo = async (
		payload: DecomposeVideoBody,
		options?: {
			redirectSuffix?: string;
			precomposedScenes?: DecomposedScene[];
			traceGroupId?: string;
		},
	) => {
		setIsCreating(true);
		try {
			let scenes = options?.precomposedScenes;
			let traceGroupId = options?.traceGroupId;

			if (!scenes) {
				const decompositionResponse = await apiClient.post(
					"/projects/decompose",
					payload as unknown as Record<string, unknown>,
				);
				scenes = decompositionResponse.data.scenes as DecomposedScene[];
				traceGroupId = decompositionResponse.data
					.traceGroupId as string | undefined;
			}

			const createPayload: CreateVideoBody = {
				prompt: payload.prompt,
				template: payload.template,
				language: payload.language,
				character: payload.character,
				tone: payload.tone,
					visualStyle: payload.visualStyle,
					subCategory: payload.subCategory,
					audioMode: payload.audioMode,
					keepSourceAudioWhenAvailable: payload.keepSourceAudioWhenAvailable,
					targetDurationSeconds: payload.targetDurationSeconds,
					subtitleEnabled: payload.subtitleEnabled,
				ambienceTrackId: payload.ambienceTrackId,
				decomposeTraceGroupId: traceGroupId,
				scenes,
			};
			const response = await apiClient.post(
				"/projects",
				createPayload as unknown as Record<string, unknown>,
			);
			const newVideo: VideoListItem = response.data;

			setVideos((prev: VideoListItem[]) => [newVideo, ...prev]);
			router.push(`/videos/${newVideo.id}${options?.redirectSuffix ?? ""}`);

			return newVideo;
		} catch (error) {
			console.error("Erreur création vidéo:", error);
			const message =
				error instanceof Error ? error.message : "Impossible de lancer la génération.";
			if (message.toLowerCase().includes("crédits insuffisants")) {
				toast.error("Credits insuffisants. Redirection vers la page tarifs.");
				router.push("/settings/pricing");
			} else {
				toast.error("Impossible de lancer la génération.");
			}
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	const createStoryboardProject = async (
		payload: CreateStoryboardProjectBody,
		options?: { redirectSuffix?: string },
	) => {
		setIsCreating(true);
		try {
			const response = await apiClient.post(
				"/projects/storyboard",
				payload as unknown as Record<string, unknown>,
			);
			const newVideo: VideoListItem = response.data;

			setVideos((prev: VideoListItem[]) => [newVideo, ...prev]);
			router.push(`/videos/${newVideo.id}${options?.redirectSuffix ?? ""}`);
			return newVideo;
		} catch (error) {
			console.error("Erreur création storyboard:", error);
			toast.error("Impossible de créer le storyboard.");
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	return { createVideo, createStoryboardProject, isCreating };
};
