"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { ProjectInitSummaryCard } from "@/components/videos/ProjectInitSummaryCard";
import { useLanguage } from "@/context/LanguageContext";
import { useProjectPolling } from "@/hooks/useProjectPolling";
import { inferTargetDurationSeconds } from "@/components/videos/wizard/videoWizard.utils";

export default function ProjectBriefPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const { project, error } = useProjectPolling(id);

	if (error) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.brief.title}</Typography>
				<Typography color="muted">{error}</Typography>
			</div>
		);
	}

	if (!project) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.brief.title}</Typography>
				<Typography color="muted">{copy.videos.list.loading}</Typography>
			</div>
		);
	}

	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-2">
					<Typography variant="h2">
						{copy.videos.detail.brief.title}
					</Typography>
					<Typography color="muted">
						{copy.videos.detail.brief.subtitle}
					</Typography>
				</div>
				<Link href={`/projects/${id}`}>
					<Button variant="outline" leftIcon={ArrowLeft}>
						{copy.videos.detail.brief.backToCreate}
					</Button>
				</Link>
			</div>

			<ProjectInitSummaryCard
				prompt={project.prompt}
				visualStyle={project.briefAnalysis?.visualStyle ?? "none"}
				targetDurationSeconds={inferTargetDurationSeconds(project)}
			/>
		</div>
	);
}
