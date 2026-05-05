"use client";

import type { ProfileAudioTrack } from "@framly/shared";
import { Music4, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants, Button } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Typography } from "@/components/ui/Typography";
import { UploadDropzone } from "@/components/ui/UploadDropZone";
import { useLanguage } from "@/context/LanguageContext";
import { useProfileAudioTracks } from "@/hooks/useProfileAudioTracks";
import { cn } from "@/lib/utils";

function formatDuration(
	durationSeconds: number | null,
	fallback: string,
): string {
	if (durationSeconds === null || !Number.isFinite(durationSeconds)) {
		return fallback;
	}
	const rounded = Math.max(0, Math.round(durationSeconds));
	const minutes = Math.floor(rounded / 60);
	const seconds = rounded % 60;
	return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function formatBytes(sizeBytes: number) {
	if (sizeBytes < 1024 * 1024) {
		return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
	}
	return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function TrackRow({
	track,
	isDeleting,
	onDelete,
	durationUnknownLabel,
	deleteLabel,
}: {
	track: ProfileAudioTrack;
	isDeleting: boolean;
	onDelete: (trackId: string) => Promise<void>;
	durationUnknownLabel: string;
	deleteLabel: string;
}) {
	return (
		<Card variant="muted" className="border-border/70">
			<CardContent className="flex flex-col gap-4 pt-6 md:flex-row md:items-center md:justify-between">
				<div className="min-w-0 flex-1">
					<Typography bold className="truncate">
						{track.label}
					</Typography>
					<Typography variant="sm" color="muted" className="truncate">
						{track.fileName}
					</Typography>
					<Typography variant="sm" color="muted">
						{formatDuration(track.durationSeconds, durationUnknownLabel)} ·{" "}
						{formatBytes(track.sizeBytes)}
					</Typography>
				</div>

				<div className="flex flex-col gap-3 md:min-w-[20rem]">
					<audio
						controls
						preload="none"
						src={track.previewUrl ?? undefined}
						className="w-full"
					>
						{track.previewUrl ? null : durationUnknownLabel}
					</audio>
					<div className="flex justify-end">
						<Button
							type="button"
							variant="outline"
							size="sm"
							leftIcon={Trash2}
							loading={isDeleting}
							onClick={() => void onDelete(track.id)}
						>
							{deleteLabel}
						</Button>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

export function ProfileAudioLibrary() {
	const { copy } = useLanguage();
	const {
		tracks,
		isLoading,
		isUploading,
		deletingTrackId,
		upload,
		remove,
	} = useProfileAudioTracks();
	const audioCopy = copy.settings.audio;

	async function handleFiles(files: FileList) {
		const file = files.item(0);
		if (!file) return;
		try {
			await upload(file);
			toast.success(audioCopy.uploadSuccess);
		} catch {
			toast.error(audioCopy.uploadError);
		}
	}

	async function handleDelete(trackId: string) {
		try {
			await remove(trackId);
			toast.success(audioCopy.deleteSuccess);
		} catch {
			toast.error(audioCopy.deleteError);
		}
	}

	return (
		<div className="space-y-6">
			<Card>
				<CardHeader>
					<CardTitle>{audioCopy.title}</CardTitle>
					<CardDescription>{audioCopy.description}</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<UploadDropzone
						onFiles={handleFiles}
						accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,audio/aac,audio/ogg"
						multiple={false}
						loading={isUploading}
						title={audioCopy.uploadTitle}
						description={audioCopy.uploadDescription}
					/>
					<div>
						<span
							className={cn(
								buttonVariants({ variant: "outline", size: "sm" }),
								"pointer-events-none",
							)}
						>
							{audioCopy.openInSetup}
						</span>
					</div>
				</CardContent>
			</Card>

			<section className="space-y-4">
				<div className="space-y-1">
					<Typography variant="h3">{audioCopy.libraryTitle}</Typography>
				</div>

				{isLoading ? (
					<div className="space-y-3">
						<Skeleton className="h-32 w-full rounded-[var(--radius)]" />
						<Skeleton className="h-32 w-full rounded-[var(--radius)]" />
					</div>
				) : tracks.length === 0 ? (
					<EmptyState
						icon={Music4}
						title={audioCopy.emptyTitle}
						description={audioCopy.emptyDescription}
					/>
				) : (
					<div className="space-y-3">
						{tracks.map((track) => (
							<TrackRow
								key={track.id}
								track={track}
								isDeleting={deletingTrackId === track.id}
								onDelete={handleDelete}
								durationUnknownLabel={audioCopy.durationUnknown}
								deleteLabel={audioCopy.delete}
							/>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
