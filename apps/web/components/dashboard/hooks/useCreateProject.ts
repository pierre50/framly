"use client";

import type {
	CreateProjectBody,
	DecomposedScene,
	DecomposeProjectBody,
	GenerateStoryboardBody,
	ProjectListItem,
} from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useProjects } from "@/context/ProjectsContext";
import { apiClient } from "@/lib/api-client";

export const useCreateProject = () => {
	const router = useRouter();
	const { setProjects } = useProjects();

	const [isCreating, setIsCreating] = useState(false);

	const createProject = async (
		payload: DecomposeProjectBody,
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

			const createPayload: CreateProjectBody = {
				prompt: payload.prompt,
				template: payload.template,
				language: payload.language,
				character: payload.character,
				tone: payload.tone,
					visualStyle: payload.visualStyle,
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
			const newProject: ProjectListItem = response.data;

			setProjects((prev: ProjectListItem[]) => [newProject, ...prev]);
			router.push(`/projects/${newProject.id}${options?.redirectSuffix ?? ""}`);

			return newProject;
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
		payload: GenerateStoryboardBody,
		options?: { redirectSuffix?: string },
	) => {
		setIsCreating(true);
		try {
			const response = await apiClient.post(
				"/projects/storyboard/propose",
				payload as unknown as Record<string, unknown>,
			);
			const newProject: ProjectListItem = response.data;

			setProjects((prev: ProjectListItem[]) => [newProject, ...prev]);
			router.push(`/projects/${newProject.id}${options?.redirectSuffix ?? ""}`);
			return newProject;
		} catch (error) {
			console.error("Erreur création storyboard:", error);
			toast.error("Impossible de créer le storyboard.");
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	return { createProject, createStoryboardProject, isCreating };
};
