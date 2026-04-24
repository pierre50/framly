"use client";

import type {
	CreateProjectDraftBody,
	CreateProjectBody,
	DecomposedScene,
	DecomposeProjectBody,
	GenerateStoryboardBody,
	ProjectListItem,
} from "@framly/shared";
import { API_ERROR_CODES, getVideoUiCopy } from "@framly/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useProjects } from "@/context/ProjectsContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/utils";

export const useCreateProject = () => {
	const router = useRouter();
	const { setProjects } = useProjects();
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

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
				outputLanguages: payload.outputLanguages,
				character: payload.character,
				tone: payload.tone,
				visualStyle: payload.visualStyle,
				audioMode: payload.audioMode,
				voiceGender: payload.voiceGender,
				keepSourceAudioWhenAvailable: payload.keepSourceAudioWhenAvailable,
				targetDurationSeconds: payload.targetDurationSeconds,
				subtitleEnabled: payload.subtitleEnabled,
				lowQuality: payload.lowQuality,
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
			const message = getErrorMessage(error, copy.page.toasts.decomposeError);
			const errorCode =
				error instanceof Error && "code" in error
					? (error as Error & { code?: string }).code
					: undefined;
			if (
				errorCode === API_ERROR_CODES.insufficientCredits ||
				message.toLowerCase().includes("crédits insuffisants") ||
				message.toLowerCase().includes("not enough credits")
			) {
				toast.error(message);
				router.push("/settings/pricing");
			} else {
				toast.error(message);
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
			toast.error(getErrorMessage(error, copy.page.generatingScenes));
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	const createProjectDraft = async (
		payload: CreateProjectDraftBody,
		options?: { redirectSuffix?: string },
	) => {
		setIsCreating(true);
		try {
			const response = await apiClient.post(
				"/projects/draft",
				payload as unknown as Record<string, unknown>,
			);
			const newProject: ProjectListItem = response.data;

			setProjects((prev: ProjectListItem[]) => [newProject, ...prev]);
			router.push(`/projects/${newProject.id}${options?.redirectSuffix ?? ""}`);
			return newProject;
		} catch (error) {
			console.error("Erreur création brouillon projet:", error);
			toast.error(getErrorMessage(error, copy.page.creatingDraft));
			throw error;
		} finally {
			setIsCreating(false);
		}
	};

	return {
		createProject,
		createProjectDraft,
		createStoryboardProject,
		isCreating,
	};
};
