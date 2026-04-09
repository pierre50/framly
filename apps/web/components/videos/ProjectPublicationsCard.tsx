"use client";

import type {
	ProjectPublication,
	PublicationPlatform,
	UpdateProjectPublicationBody,
} from "@framly/shared";
import { ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";

interface ProjectPublicationsCardProps {
	projectId: string;
	publications: ProjectPublication[];
	onUpdated: () => Promise<void>;
}

interface PublicationDraft {
	platform: PublicationPlatform;
	url: string;
	title: string;
	publishedAt: string;
	viewCount: string;
	likeCount: string;
	commentCount: string;
}

const PLATFORM_OPTIONS: PublicationPlatform[] = [
	"tiktok",
	"youtube_short",
	"youtube",
];

function toDraft(publication: ProjectPublication): PublicationDraft {
	return {
		platform: publication.platform,
		url: publication.url,
		title: publication.title ?? "",
		publishedAt: publication.publishedAt?.slice(0, 10) ?? "",
		viewCount:
			publication.viewCount === null ? "" : String(publication.viewCount),
		likeCount:
			publication.likeCount === null ? "" : String(publication.likeCount),
		commentCount:
			publication.commentCount === null ? "" : String(publication.commentCount),
	};
}

function toNullableNumber(value: string) {
	if (!value.trim()) return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
}

function toNullableDate(value: string) {
	if (!value) return null;
	return new Date(`${value}T12:00:00`).toISOString();
}

export function ProjectPublicationsCard({
	projectId,
	publications,
	onUpdated,
}: ProjectPublicationsCardProps) {
	const { copy } = useLanguage();
	const [createDraft, setCreateDraft] = useState<PublicationDraft>({
		platform: "tiktok",
		url: "",
		title: "",
		publishedAt: "",
		viewCount: "",
		likeCount: "",
		commentCount: "",
	});
	const [drafts, setDrafts] = useState<Record<string, PublicationDraft>>({});
	const [isCreating, setIsCreating] = useState(false);
	const [savingId, setSavingId] = useState<string | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);

	useEffect(() => {
		setDrafts(
			Object.fromEntries(
				publications.map((publication) => [publication.id, toDraft(publication)]),
			),
		);
	}, [publications]);

	const totalViews = publications.reduce(
		(sum, publication) => sum + (publication.viewCount ?? 0),
		0,
	);

	async function handleCreatePublication() {
		if (!createDraft.url.trim()) return;

		setIsCreating(true);
		try {
			await apiClient.post(`/projects/${projectId}/publications`, {
				platform: createDraft.platform,
				url: createDraft.url.trim(),
				title: createDraft.title.trim() || null,
				publishedAt: toNullableDate(createDraft.publishedAt),
				viewCount: toNullableNumber(createDraft.viewCount),
				likeCount: toNullableNumber(createDraft.likeCount),
				commentCount: toNullableNumber(createDraft.commentCount),
			});
			setCreateDraft({
				platform: createDraft.platform,
				url: "",
				title: "",
				publishedAt: "",
				viewCount: "",
				likeCount: "",
				commentCount: "",
			});
			await onUpdated();
			toast.success(copy.videos.detail.settings.publications.createSuccess);
		} catch {
			toast.error(copy.videos.detail.settings.publications.createError);
		} finally {
			setIsCreating(false);
		}
	}

	async function handleSavePublication(publicationId: string) {
		const draft = drafts[publicationId];
		if (!draft) return;

		setSavingId(publicationId);
		const payload: UpdateProjectPublicationBody = {
			platform: draft.platform,
			url: draft.url.trim(),
			title: draft.title.trim() || null,
			publishedAt: toNullableDate(draft.publishedAt),
			viewCount: toNullableNumber(draft.viewCount),
			likeCount: toNullableNumber(draft.likeCount),
			commentCount: toNullableNumber(draft.commentCount),
		};

		try {
			await apiClient.patch(
				`/projects/${projectId}/publications/${publicationId}`,
				payload as Record<string, unknown>,
			);
			await onUpdated();
			toast.success(copy.videos.detail.settings.publications.saveSuccess);
		} catch {
			toast.error(copy.videos.detail.settings.publications.saveError);
		} finally {
			setSavingId(null);
		}
	}

	async function handleDeletePublication(publicationId: string) {
		setDeletingId(publicationId);
		try {
			await apiClient.delete(`/projects/${projectId}/publications/${publicationId}`);
			await onUpdated();
			toast.success(copy.videos.detail.settings.publications.deleteSuccess);
		} catch {
			toast.error(copy.videos.detail.settings.publications.deleteError);
		} finally {
			setDeletingId(null);
		}
	}

	function renderPlatformPicker(
		selected: PublicationPlatform,
		onSelect: (platform: PublicationPlatform) => void,
	) {
		return (
			<div className="grid gap-2 sm:grid-cols-3">
				{PLATFORM_OPTIONS.map((platform) => (
					<ToggleButton
						key={platform}
						selected={selected === platform}
						onClick={() => onSelect(platform)}
						className="min-h-10 px-3"
					>
						{copy.videos.detail.settings.publications.platforms[platform]}
					</ToggleButton>
				))}
			</div>
		);
	}

	return (
		<Card>
			<CardHeader className="space-y-2">
				<CardTitle>{copy.videos.detail.settings.publications.title}</CardTitle>
				<Typography color="muted">
					{copy.videos.detail.settings.publications.subtitle}
				</Typography>
				<Typography variant="sm" color="muted">
					{copy.videos.detail.settings.publications.summary(
						publications.length,
						totalViews,
					)}
				</Typography>
			</CardHeader>
			<CardContent className="space-y-6">
				<div className="space-y-4 rounded-(--radius) border border-border/60 bg-surface-2 p-4">
					<FormField
						id="publication-platform-create"
						label={copy.videos.detail.settings.publications.platformLabel}
					>
						{renderPlatformPicker(createDraft.platform, (platform) =>
							setCreateDraft((current) => ({ ...current, platform })),
						)}
					</FormField>

					<div className="grid gap-4 md:grid-cols-2">
						<FormField
							id="publication-url-create"
							label={copy.videos.detail.settings.publications.urlLabel}
						>
							<Input
								id="publication-url-create"
								value={createDraft.url}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										url: event.target.value,
									}))
								}
								placeholder={copy.videos.detail.settings.publications.urlPlaceholder}
							/>
						</FormField>

						<FormField
							id="publication-title-create"
							label={copy.videos.detail.settings.publications.publicationTitleLabel}
						>
							<Input
								id="publication-title-create"
								value={createDraft.title}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										title: event.target.value,
									}))
								}
								placeholder={
									copy.videos.detail.settings.publications.publicationTitlePlaceholder
								}
							/>
						</FormField>
					</div>

					<div className="grid gap-4 md:grid-cols-4">
						<FormField
							id="publication-date-create"
							label={copy.videos.detail.settings.publications.publishedAtLabel}
						>
							<Input
								id="publication-date-create"
								type="date"
								value={createDraft.publishedAt}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										publishedAt: event.target.value,
									}))
								}
							/>
						</FormField>

						<FormField
							id="publication-views-create"
							label={copy.videos.detail.settings.publications.viewCountLabel}
						>
							<Input
								id="publication-views-create"
								type="number"
								min={0}
								value={createDraft.viewCount}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										viewCount: event.target.value,
									}))
								}
							/>
						</FormField>

						<FormField
							id="publication-likes-create"
							label={copy.videos.detail.settings.publications.likeCountLabel}
						>
							<Input
								id="publication-likes-create"
								type="number"
								min={0}
								value={createDraft.likeCount}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										likeCount: event.target.value,
									}))
								}
							/>
						</FormField>

						<FormField
							id="publication-comments-create"
							label={copy.videos.detail.settings.publications.commentCountLabel}
						>
							<Input
								id="publication-comments-create"
								type="number"
								min={0}
								value={createDraft.commentCount}
								onChange={(event) =>
									setCreateDraft((current) => ({
										...current,
										commentCount: event.target.value,
									}))
								}
							/>
						</FormField>
					</div>

					<Button
						onClick={handleCreatePublication}
						loading={isCreating}
						disabled={!createDraft.url.trim()}
						leftIcon={Plus}
					>
						{copy.videos.detail.settings.publications.add}
					</Button>
				</div>

				{publications.length === 0 ? (
					<Typography color="muted">
						{copy.videos.detail.settings.publications.empty}
					</Typography>
				) : (
					<div className="space-y-4">
						{publications.map((publication) => {
							const draft = drafts[publication.id] ?? toDraft(publication);
							return (
								<div
									key={publication.id}
									className="space-y-4 rounded-(--radius) border border-border/60 p-4"
								>
									<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
										<div className="space-y-1">
											<Typography variant="h3">
												{
													copy.videos.detail.settings.publications.platforms[
														publication.platform
													]
												}
											</Typography>
											<a
												href={publication.url}
												target="_blank"
												rel="noreferrer"
												className="inline-flex items-center gap-2 text-sm text-primary"
											>
												<ExternalLink className="h-4 w-4" />
												{copy.videos.detail.settings.publications.openLink}
											</a>
										</div>
										<div className="flex gap-2">
											<Button
												variant="outline"
												size="sm"
												leftIcon={Save}
												loading={savingId === publication.id}
												onClick={() => handleSavePublication(publication.id)}
											>
												{copy.videos.detail.settings.publications.save}
											</Button>
											<Button
												variant="destructiveGlass"
												size="sm"
												leftIcon={Trash2}
												loading={deletingId === publication.id}
												onClick={() => handleDeletePublication(publication.id)}
											>
												{copy.videos.detail.settings.publications.delete}
											</Button>
										</div>
									</div>

									<FormField
										id={`publication-platform-${publication.id}`}
										label={copy.videos.detail.settings.publications.platformLabel}
									>
										{renderPlatformPicker(draft.platform, (platform) =>
											setDrafts((current) => ({
												...current,
												[publication.id]: { ...draft, platform },
											}))
										)}
									</FormField>

									<div className="grid gap-4 md:grid-cols-2">
										<FormField
											id={`publication-url-${publication.id}`}
											label={copy.videos.detail.settings.publications.urlLabel}
										>
											<Input
												id={`publication-url-${publication.id}`}
												value={draft.url}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															url: event.target.value,
														},
													}))
												}
											/>
										</FormField>

										<FormField
											id={`publication-title-${publication.id}`}
											label={
												copy.videos.detail.settings.publications
													.publicationTitleLabel
											}
										>
											<Input
												id={`publication-title-${publication.id}`}
												value={draft.title}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															title: event.target.value,
														},
													}))
												}
											/>
										</FormField>
									</div>

									<div className="grid gap-4 md:grid-cols-4">
										<FormField
											id={`publication-date-${publication.id}`}
											label={
												copy.videos.detail.settings.publications.publishedAtLabel
											}
										>
											<Input
												id={`publication-date-${publication.id}`}
												type="date"
												value={draft.publishedAt}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															publishedAt: event.target.value,
														},
													}))
												}
											/>
										</FormField>

										<FormField
											id={`publication-views-${publication.id}`}
											label={
												copy.videos.detail.settings.publications.viewCountLabel
											}
										>
											<Input
												id={`publication-views-${publication.id}`}
												type="number"
												min={0}
												value={draft.viewCount}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															viewCount: event.target.value,
														},
													}))
												}
											/>
										</FormField>

										<FormField
											id={`publication-likes-${publication.id}`}
											label={
												copy.videos.detail.settings.publications.likeCountLabel
											}
										>
											<Input
												id={`publication-likes-${publication.id}`}
												type="number"
												min={0}
												value={draft.likeCount}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															likeCount: event.target.value,
														},
													}))
												}
											/>
										</FormField>

										<FormField
											id={`publication-comments-${publication.id}`}
											label={
												copy.videos.detail.settings.publications
													.commentCountLabel
											}
										>
											<Input
												id={`publication-comments-${publication.id}`}
												type="number"
												min={0}
												value={draft.commentCount}
												onChange={(event) =>
													setDrafts((current) => ({
														...current,
														[publication.id]: {
															...draft,
															commentCount: event.target.value,
														},
													}))
												}
											/>
										</FormField>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
