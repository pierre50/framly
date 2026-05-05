"use client";

import { type ProjectListItem } from "@framly/shared";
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
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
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
import { ProjectFavoriteButton } from "../videos/ProjectFavoriteButton";

const TEMPLATE_ICONS = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
} as const;

const IN_PROGRESS_STATUSES: ProjectListItem["status"][] = [
	"generating_storyboard",
	"decomposing",
	"generating_audio",
	"generating_images",
	"generating_videos",
	"assembling",
];

const PLACEHOLDER_ICONS: Partial<
	Record<ProjectListItem["status"], typeof Clapperboard>
> = {
	images_ready: Images,
	generating_videos: Images,
};

interface ProjectItemProps {
	project: ProjectListItem;
	showActions?: boolean;
}

export const ProjectItem = ({
	project,
	showActions = false,
}: ProjectItemProps) => {
	const { copy, language } = useLanguage();
	const router = useRouter();
	const { deleteProject } = useProjects();
	const videoRef = useRef<HTMLVideoElement>(null);
	const [videoLoaded, setVideoLoaded] = useState(false);
	const templateLabels: Record<ProjectListItem["template"], string> = {
		educatif: copy.dashboard.videoItem.templateLabels.educatif,
		cinema: copy.dashboard.videoItem.templateLabels.cinema,
		anime: copy.dashboard.videoItem.templateLabels.anime,
	};
	const statusBadge: Record<
		ProjectListItem["status"],
		{
			label: string;
			variant: "primaryGlass" | "successGlass" | "destructiveGlass" | "outline";
		}
	> = {
		setup_draft: {
			label: copy.dashboard.videoItem.statusLabels.setup_draft,
			variant: "outline",
		},
		pending: {
			label: copy.dashboard.videoItem.statusLabels.pending,
			variant: "outline",
		},
		storyboard_ready: {
			label: copy.dashboard.videoItem.statusLabels.storyboard_ready,
			variant: "outline",
		},
		decomposing: {
			label: copy.dashboard.videoItem.statusLabels.decomposing,
			variant: "primaryGlass",
		},
		generating_storyboard: {
			label: copy.dashboard.videoItem.statusLabels.generating_storyboard,
			variant: "primaryGlass",
		},
		generating_audio: {
			label: copy.dashboard.videoItem.statusLabels.generating_audio,
			variant: "primaryGlass",
		},
		audio_ready: {
			label: copy.dashboard.videoItem.statusLabels.audio_ready,
			variant: "primaryGlass",
		},
		generating_images: {
			label: copy.dashboard.videoItem.statusLabels.generating_images,
			variant: "primaryGlass",
		},
		images_ready: {
			label: copy.dashboard.videoItem.statusLabels.images_ready,
			variant: "primaryGlass",
		},
		generating_videos: {
			label: copy.dashboard.videoItem.statusLabels.generating_videos,
			variant: "primaryGlass",
		},
		videos_ready: {
			label: copy.dashboard.videoItem.statusLabels.videos_ready,
			variant: "primaryGlass",
		},
		assembling: {
			label: copy.dashboard.videoItem.statusLabels.assembling,
			variant: "primaryGlass",
		},
		done: {
			label: copy.dashboard.videoItem.statusLabels.done,
			variant: "successGlass",
		},
		error: {
			label: copy.dashboard.videoItem.statusLabels.error,
			variant: "destructiveGlass",
		},
	};

	const Icon = TEMPLATE_ICONS[project.template];
	const PlaceholderIcon = PLACEHOLDER_ICONS[project.status] ?? Icon;
	const badge = statusBadge[project.status];
	const hasVideo = project.status === "done" && !!project.finalVideoUrl;
	const createdAt = new Date(project.createdAt).toLocaleDateString(
		language === "en" ? "en-US" : "fr-FR",
		{
		day: "numeric",
		month: "short",
		year: "numeric",
		},
	);

	return (
		<Callout
			isClickable
			showArrow={false}
			className="transition-all hover:border-primary/40 hover:bg-accent/30"
			onClick={() => router.push(`/projects/${project.id}`)}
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
							{project.isArchived && (
								<Badge variant="outline" className="shrink-0">
									{copy.videos.list.archivedBadge}
								</Badge>
							)}
							<Typography
								variant="xs"
								color="muted"
								className="inline-flex items-center rounded-full border border-border/60 bg-background/70 px-2 py-1"
							>
								{templateLabels[project.template]}
							</Typography>
						</div>
						<Typography
							variant="sm"
							className="line-clamp-1 text-foreground text-[15px] leading-5 font-medium"
						>
							{project.title ?? project.prompt}
						</Typography>
						<Typography
							variant="xs"
							color="muted"
							className="line-clamp-2 leading-5"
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
									{copy.dashboard.videoItem.previewAvailable}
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
						<ProjectFavoriteButton
							projectId={project.id}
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
												{copy.dashboard.videoItem.delete}
											</DropdownMenuItem>
										</AlertDialogTrigger>
									</DropdownMenuContent>
								</DropdownMenu>

								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle asChild>
											<Typography variant="h3" color="error">
												{copy.dashboard.videoItem.deleteTitle}
											</Typography>
										</AlertDialogTitle>
										<AlertDialogDescription>
											{copy.dashboard.videoItem.deleteDescription}
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>
											{copy.dashboard.videoItem.cancel}
										</AlertDialogCancel>
										<AlertDialogAction asChild>
											<Button
												variant="destructive"
												onClick={() => deleteProject(project.id)}
											>
												{copy.dashboard.videoItem.delete}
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
