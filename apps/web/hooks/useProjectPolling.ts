"use client";

import { getWebCopy, type Project } from "@framly/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { apiClient } from "@/lib/api-client";

const POLL_INTERVAL = 2000;

function isTerminal(project: Project): boolean {
	if (project.status === "done" || project.status === "error") return true;

	if (
		project.scenes.length > 0 &&
		project.scenes.every((s) => s.status === "error")
	) {
		return true;
	}

	const hasActiveSceneGeneration = project.scenes.some(
		(s) =>
			s.status === "generating_audio" ||
			s.status === "generating_image" ||
			s.status === "generating_video",
	);

	if (hasActiveSceneGeneration) return false;

	return ![
		"pending",
		"generating_audio",
		"generating_images",
		"generating_videos",
		"assembling",
	].includes(project.status);
}

export function useProjectPolling(projectId: string) {
	const [project, setProject] = useState<Project | null>(null);
	const [error, setError] = useState<string | null>(null);
	const timeoutRef = useRef<NodeJS.Timeout | null>(null);
	const cancelledRef = useRef(false);
	const forcePollUntilRef = useRef(0);
	const { language } = useLanguage();
	const copy = getWebCopy(language);
	const { setProjects } = useProjects();

	const fetchProject = useCallback(
		async (shouldContinuePolling: boolean) => {
			try {
				const res = await apiClient.get(`/projects/${projectId}`);
				const fetched: Project = res.data;

				if (cancelledRef.current) return;
				setError(null);
				setProject(fetched);

				setProjects((prev) =>
					prev.map((p) =>
						p.id === fetched.id
							? {
									...p,
									title: fetched.title,
									status: fetched.status,
									isFavorite: fetched.isFavorite,
									isArchived: fetched.isArchived,
									archivedAt: fetched.archivedAt,
									updatedAt: fetched.updatedAt,
									finalVideoUrl: fetched.finalVideoUrl,
								}
							: p,
					),
				);

				if (shouldContinuePolling && (!isTerminal(fetched) || Date.now() < forcePollUntilRef.current)) {
					timeoutRef.current = setTimeout(() => {
						void fetchProject(true);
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
						void fetchProject(true);
					}, POLL_INTERVAL * 2);
				}
			}
		},
		[copy.app.hooks.videoPolling.networkError, projectId, setProjects],
	);

	const poll = useCallback(async () => {
		await fetchProject(true);
	}, [fetchProject]);

	const refresh = useCallback(async () => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		await fetchProject(false);
	}, [fetchProject]);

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

	const triggerForcePoll = useCallback(
		(durationMs: number) => {
			forcePollUntilRef.current = Date.now() + durationMs;
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
			cancelledRef.current = false;
			void poll();
		},
		[poll],
	);

	return {
		project,
		error,
		triggerPoll,
		triggerForcePoll,
		refresh,
	};
}
