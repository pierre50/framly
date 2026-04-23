"use client";

import type { ProjectAiCall } from "@framly/shared";
import { use, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { ProjectAiCallsPanel } from "@/components/videos/ProjectAiCallsPanel";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";

export default function ProjectJournalPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const [calls, setCalls] = useState<ProjectAiCall[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		apiClient
			.get(`/projects/${id}/ai-calls`)
			.then((response) => {
				if (cancelled) return;
				setCalls(response.data as ProjectAiCall[]);
				setError(null);
			})
			.catch((err) => {
				if (cancelled) return;
				setError(err instanceof Error ? err.message : "Unable to load AI logs.");
			});

		return () => {
			cancelled = true;
		};
	}, [id]);

	if (error) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.ai.title}</Typography>
				<Card variant="error">
					<CardContent>
						<Typography color="muted">{error}</Typography>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (!calls) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.ai.title}</Typography>
				<Typography color="muted">{copy.videos.list.loading}</Typography>
			</div>
		);
	}

	return <ProjectAiCallsPanel projectId={id} calls={calls} />;
}
