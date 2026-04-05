"use client";

import type { VideoListItem } from "@framly/shared";
import {
	BookOpen,
	CalendarDays,
	Clapperboard,
	Images,
	Loader2,
	MoreHorizontal,
	Sword,
	Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useVideos } from "@/context/VideosContext";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "../ui/AlertDialog";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Callout } from "../ui/Callout";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "../ui/DropdownMenu";
import { Typography } from "../ui/Typography";
import { VideoFavoriteButton } from "../videos/VideoFavoriteButton";

const TEMPLATE_ICONS = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
} as const;

const TEMPLATE_LABELS: Record<VideoListItem["template"], string> = {
	educatif: "Animation 3D",
	cinema: "Realiste",
	anime: "Illustration 2D",
};

const STATUS_BADGE: Record<
	VideoListItem["status"],
	{
		label: string;
		variant: "primaryGlass" | "successGlass" | "destructiveGlass" | "outline";
	}
> = {
	pending: { label: "En attente", variant: "outline" },
	generating_audio: { label: "Voix…", variant: "primaryGlass" },
	audio_ready: { label: "Voix prêtes", variant: "primaryGlass" },
	generating_images: { label: "Images…", variant: "primaryGlass" },
	images_ready: { label: "Images prêtes", variant: "primaryGlass" },
	generating_videos: { label: "Vidéos…", variant: "primaryGlass" },
	videos_ready: { label: "Vidéos prêtes", variant: "primaryGlass" },
	assembling: { label: "Finalisation…", variant: "primaryGlass" },
	done: { label: "Terminée", variant: "successGlass" },
	error: { label: "Erreur", variant: "destructiveGlass" },
};

const IN_PROGRESS_STATUSES: VideoListItem["status"][] = [
	"generating_audio",
	"generating_images",
	"generating_videos",
	"assembling",
];

const PLACEHOLDER_ICONS: Partial<
	Record<VideoListItem["status"], typeof Clapperboard>
> = {
	images_ready: Images,
	generating_videos: Images,
};

interface VideoItemProps {
	project: VideoListItem;
	showActions?: boolean;
}

export const VideoItem = ({ project, showActions = false }: VideoItemProps) => {
	const router = useRouter();
	const { deleteVideo } = useVideos();
	const videoRef = useRef<HTMLVideoElement>(null);
	const [videoLoaded, setVideoLoaded] = useState(false);

	const Icon = TEMPLATE_ICONS[project.template];
	const PlaceholderIcon = PLACEHOLDER_ICONS[project.status] ?? Icon;
	const badge = STATUS_BADGE[project.status];
	const hasVideo = project.status === "done" && !!project.finalVideoUrl;
	const createdAt = new Date(project.createdAt).toLocaleDateString("fr-FR", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});

	return (
		<Callout
			isClickable
			showArrow={false}
			className="transition-all hover:border-primary/40 hover:bg-accent/30"
			onClick={() => router.push(`/videos/${project.id}`)}
		>
			<div className="flex items-start gap-4 min-w-0">
				{hasVideo ? (
					<button
						type="button"
						className="relative shrink-0 w-14 h-20 rounded-xl overflow-hidden border border-border/50 bg-muted shadow-sm"
						onMouseEnter={() => {
							if (videoRef.current) {
								videoRef.current.play().catch(() => {});
							}
						}}
						onMouseLeave={() => {
							if (videoRef.current) {
								videoRef.current.pause();
								videoRef.current.currentTime = 0;
							}
						}}
						onFocus={() => {
							if (videoRef.current) {
								videoRef.current.play().catch(() => {});
							}
						}}
						onBlur={() => {
							if (videoRef.current) {
								videoRef.current.pause();
								videoRef.current.currentTime = 0;
							}
						}}
					>
						<video
							ref={videoRef}
							src={project.finalVideoUrl ?? undefined}
							preload="none"
							muted
							loop
							playsInline
							onLoadedData={() => setVideoLoaded(true)}
							className="w-full h-full object-cover"
						/>
						{!videoLoaded && (
							<div className="absolute inset-0 bg-muted flex items-center justify-center">
								<Clapperboard className="h-4 w-4 text-muted-foreground/50" />
							</div>
						)}
					</button>
				) : (
					<div className="relative flex shrink-0 h-20 w-14 items-center justify-center rounded-xl border border-border/50 bg-muted shadow-sm">
						<PlaceholderIcon className="h-4 w-4 text-muted-foreground/70" />
					</div>
				)}
				<div className="flex flex-1 min-w-0 items-start justify-between gap-4">
					<div className="min-w-0 flex-1 space-y-2">
						<div className="flex flex-wrap items-center gap-2">
							<Badge variant={badge.variant} className="shrink-0">
								{IN_PROGRESS_STATUSES.includes(project.status) && (
									<Loader2 className="h-3 w-3 animate-spin mr-1" />
								)}
								{badge.label}
							</Badge>
							<Typography
								variant="xs"
								color="muted"
								className="inline-flex items-center rounded-full border border-border/60 bg-background/70 px-2 py-1"
							>
								{TEMPLATE_LABELS[project.template]}
							</Typography>
						</div>
						<Typography
							variant="sm"
							className="line-clamp-2 text-foreground text-[15px] leading-5 font-medium"
						>
							{project.prompt}
						</Typography>
						<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
							<Typography
								variant="xs"
								color="muted"
								className="inline-flex items-center gap-1.5"
							>
								<CalendarDays className="h-3.5 w-3.5" />
								{createdAt}
							</Typography>
							{hasVideo && (
								<Typography variant="xs" color="muted">
									Preview disponible
								</Typography>
							)}
						</div>
					</div>

					<div
						role="none"
						className="shrink-0 flex items-center gap-1 pt-0.5"
						onClick={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
					>
						<VideoFavoriteButton
							videoId={project.id}
							isFavorite={project.isFavorite}
						/>

						{showActions && (
							<AlertDialog>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button
											variant="ghost"
											size="icon"
											leftIcon={MoreHorizontal}
										/>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<AlertDialogTrigger asChild>
											<DropdownMenuItem
												className="text-destructive focus:text-destructive"
												onSelect={(e) => e.preventDefault()}
											>
												<Trash2 className="h-4 w-4 mr-2" />
												Supprimer
											</DropdownMenuItem>
										</AlertDialogTrigger>
									</DropdownMenuContent>
								</DropdownMenu>

								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle asChild>
											<Typography variant="h3" color="error">
												Supprimer la vidéo ?
											</Typography>
										</AlertDialogTitle>
										<AlertDialogDescription>
											Cette action est irréversible. La vidéo et tous ses jobs
											associés seront définitivement supprimés.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Annuler</AlertDialogCancel>
										<AlertDialogAction asChild>
											<Button
												variant="destructive"
												onClick={() => deleteVideo(project.id)}
											>
												Supprimer
											</Button>
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						)}
					</div>
				</div>
			</div>
		</Callout>
	);
};
