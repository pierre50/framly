"use client";

import { getWebCopy, type Project } from "@framly/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { apiClient } from "@/lib/api-client";

const POLL_INTERVAL = 2000;
// Safety: if the backend never picks up the job, stop force-polling after this duration.
const PENDING_JOB_SAFETY_MS = 8000;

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
		"generating_storyboard",
		"decomposing",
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
	// Set to true after submitting a generation job. Prevents isTerminal from
	// stopping the poll loop during the brief window where the backend hasn't
	// updated the project status yet. Cleared as soon as the backend enters an
	// active or final state, or after PENDING_JOB_SAFETY_MS as a fallback.
	const hasPendingJobRef = useRef(false);
	const pendingJobSafetyRef = useRef<NodeJS.Timeout | null>(null);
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

				// Clear the pending-job flag as soon as the backend acknowledges
				// the job: either by entering an active generation state (!isTerminal)
				// or by immediately returning an error.
				if (hasPendingJobRef.current) {
					const backendAcknowledged =
						!isTerminal(fetched) ||
						fetched.status === "error" ||
						(fetched.scenes.length > 0 && fetched.scenes.every((s) => s.status === "error"));
					if (backendAcknowledged) {
						hasPendingJobRef.current = false;
						if (pendingJobSafetyRef.current) {
							clearTimeout(pendingJobSafetyRef.current);
							pendingJobSafetyRef.current = null;
						}
					}
				}

				if (shouldContinuePolling && (!isTerminal(fetched) || hasPendingJobRef.current)) {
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
		if (pendingJobSafetyRef.current) {
			clearTimeout(pendingJobSafetyRef.current);
			pendingJobSafetyRef.current = null;
		}
		hasPendingJobRef.current = false;
		await fetchProject(false);
	}, [fetchProject]);

	useEffect(() => {
		cancelledRef.current = false;
		void poll();

		return () => {
			cancelledRef.current = true;
			if (timeoutRef.current) clearTimeout(timeoutRef.current);
			if (pendingJobSafetyRef.current) clearTimeout(pendingJobSafetyRef.current);
			hasPendingJobRef.current = false;
		};
	}, [poll]);

	const triggerPoll = useCallback(() => {
		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		cancelledRef.current = false;
		void poll();
	}, [poll]);

	// Call this immediately after submitting a generation job (images, videos,
	// audio). Sets hasPendingJobRef so the poll loop keeps running even if the
	// first fetch returns before the backend has updated the project status.
	const triggerPollAfterSubmit = useCallback(() => {
		hasPendingJobRef.current = true;

		if (pendingJobSafetyRef.current) clearTimeout(pendingJobSafetyRef.current);
		pendingJobSafetyRef.current = setTimeout(() => {
			hasPendingJobRef.current = false;
		}, PENDING_JOB_SAFETY_MS);

		if (timeoutRef.current) clearTimeout(timeoutRef.current);
		cancelledRef.current = false;
		void poll();
	}, [poll]);

	return {
		project,
		error,
		triggerPoll,
		triggerPollAfterSubmit,
		refresh,
	};
}
