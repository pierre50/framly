"use client";

import { AlertTriangle } from "lucide-react";
import type { ProjectListItem } from "@framly/shared";
import { useLanguage } from "@/context/LanguageContext";
import { EmptyState } from "../ui/EmptyState";
import { Typography } from "../ui/Typography";
import { ProjectItem } from "./ProjectItem";

export function ProjectListArchived({
	projects,
}: {
	projects?: ProjectListItem[];
}) {
	const { copy, language } = useLanguage();
	const errorProjects = (projects ?? []).filter((project) => project.status === "error");
	const errorCountLabel =
		language === "en"
			? `${errorProjects.length} video${errorProjects.length > 1 ? "s" : ""} ${copy.dashboard.videoListArchived.errorCountSuffix}`
			: `${errorProjects.length} video${errorProjects.length > 1 ? "s" : ""} ${copy.dashboard.videoListArchived.errorCountSuffix}`;

	if (!errorProjects.length) {
		return (
			<EmptyState
				title={copy.dashboard.videoListArchived.noErrorTitle}
				description={copy.dashboard.videoListArchived.noErrorDescription}
				icon={AlertTriangle}
			/>
		);
	}

	return (
		<div className="space-y-6">
			<div className="px-1">
				<Typography variant="h3">{errorCountLabel}</Typography>
				<Typography variant="sm" color="muted">
					{copy.dashboard.videoListArchived.errorDescription}
				</Typography>
			</div>
			<div className="space-y-4">
				{errorProjects.map((project) => (
					<ProjectItem key={project.id} project={project} showActions />
				))}
			</div>
		</div>
	);
}
