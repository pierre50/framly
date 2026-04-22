"use client";

import { ArchiveRestore, ArchiveX } from "lucide-react";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DangerZoneAction } from "@/components/dashboard/DangerZoneAction";
import { ProjectPublicationsCard } from "@/components/videos/ProjectPublicationsCard";
import { Button } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { useProjectPolling } from "@/hooks/useProjectPolling";
import { apiClient } from "@/lib/api-client";

export default function ProjectSettingsPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const router = useRouter();
	const { copy } = useLanguage();
	const { project, error, refresh } = useProjectPolling(id);
	const { deleteProject, refreshProjects, setProjects, toggleArchive } = useProjects();
	const [title, setTitle] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [isTogglingArchive, setIsTogglingArchive] = useState(false);

	useEffect(() => {
		if (!project) return;
		setTitle(project.title ?? project.prompt);
	}, [project]);

	async function refreshProjectContext() {
		await refresh();
		await refreshProjects();
	}

	async function handleSave() {
		const nextTitle = title.trim();
		if (!nextTitle) return;

		setIsSaving(true);
		try {
			await apiClient.patch(`/projects/${id}/meta`, { title: nextTitle });
			setProjects((current) =>
				current.map((item) =>
					item.id === id ? { ...item, title: nextTitle } : item,
				),
			);
			window.dispatchEvent(
				new CustomEvent("project-updated", {
					detail: { id, title: nextTitle },
				}),
			);
			await refreshProjectContext();
			toast.success(copy.videos.detail.settings.saveSuccess);
		} catch {
			toast.error(copy.videos.detail.settings.saveError);
		} finally {
			setIsSaving(false);
		}
	}

	async function handleDeleteProject() {
		setIsDeleting(true);
		try {
			await deleteProject(id);
			router.push("/projects");
		} finally {
			setIsDeleting(false);
		}
	}

	async function handleToggleArchive() {
		if (!project) return;

		setIsTogglingArchive(true);
		try {
			await toggleArchive(id, !project.isArchived);
			await refreshProjectContext();
			toast.success(
				project.isArchived
					? copy.videos.detail.settings.archive.restoreSuccess
					: copy.videos.detail.settings.archive.archiveSuccess,
			);
		} catch {
			toast.error(
				project.isArchived
					? copy.videos.detail.settings.archive.restoreError
					: copy.videos.detail.settings.archive.archiveError,
			);
		} finally {
			setIsTogglingArchive(false);
		}
	}

	if (error) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.settings.title}</Typography>
				<Typography color="muted">{error}</Typography>
			</div>
		);
	}

	if (!project) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h2">{copy.videos.detail.settings.title}</Typography>
				<Typography color="muted">{copy.videos.list.loading}</Typography>
			</div>
		);
	}

	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
			<div className="space-y-2">
				<Typography variant="h2">{copy.videos.detail.settings.title}</Typography>
				<Typography color="muted">
					{copy.videos.detail.settings.subtitle}
				</Typography>
			</div>

			<Card>
				<CardContent className="space-y-4">
					<FormField
						id="project-title"
						label={copy.videos.detail.settings.nameLabel}
						helper={copy.videos.detail.settings.nameHelper}
					>
						<Input
							id="project-title"
							value={title}
							onChange={(event) => setTitle(event.target.value)}
							maxLength={80}
							placeholder={copy.videos.detail.settings.namePlaceholder}
						/>
					</FormField>

					<Button
						onClick={handleSave}
						loading={isSaving}
						disabled={title.trim().length === 0}
					>
						{copy.videos.detail.settings.save}
					</Button>
				</CardContent>
			</Card>

			<Card variant={project.isArchived ? "muted" : "default"}>
				<CardHeader>
					<CardTitle>{copy.videos.detail.settings.archive.title}</CardTitle>
					<CardDescription>
						{project.isArchived
							? copy.videos.detail.settings.archive.archivedDescription
							: copy.videos.detail.settings.archive.activeDescription}
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="space-y-1">
						<Typography variant="sm" color="muted">
							{copy.videos.detail.settings.archive.helper}
						</Typography>
					</div>
					<Button
						variant={project.isArchived ? "outline" : "secondary"}
						leftIcon={project.isArchived ? ArchiveRestore : ArchiveX}
						loading={isTogglingArchive}
						onClick={handleToggleArchive}
					>
						{project.isArchived
							? copy.videos.detail.settings.archive.restore
							: copy.videos.detail.settings.archive.archive}
					</Button>
				</CardContent>
			</Card>

			<ProjectPublicationsCard
				projectId={id}
				publications={project.publications}
				onUpdated={refreshProjectContext}
			/>

			<DangerZoneAction
				title={copy.videos.detail.settings.dangerZoneTitle}
				description={copy.videos.detail.settings.dangerZoneDescription}
				buttonText={copy.dashboard.videoItem.delete}
				dialogTitle={copy.dashboard.videoItem.deleteTitle}
				dialogDescription={copy.dashboard.videoItem.deleteDescription}
				confirmationValue={copy.videos.detail.settings.confirmValue}
				onConfirm={handleDeleteProject}
				isLoading={isDeleting}
			/>
		</div>
	);
}
