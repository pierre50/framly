"use client";

import type { VideoListItem } from "@framly/shared";
import {
	BookOpen,
	Clapperboard,
	Loader2,
	MoreHorizontal,
	Sword,
	Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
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

const TEMPLATE_ICONS = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
} as const;

const STATUS_BADGE: Record<
	VideoListItem["status"],
	{
		label: string;
		variant: "primaryGlass" | "successGlass" | "destructiveGlass" | "outline";
	}
> = {
	pending: { label: "En attente", variant: "outline" },
	generating_images: { label: "Images…", variant: "primaryGlass" },
	images_ready: { label: "Images prêtes", variant: "primaryGlass" },
	generating_videos: { label: "Vidéos…", variant: "primaryGlass" },
	assembling: { label: "Finalisation…", variant: "primaryGlass" },
	done: { label: "Terminée", variant: "successGlass" },
	error: { label: "Erreur", variant: "destructiveGlass" },
};

const IN_PROGRESS_STATUSES: VideoListItem["status"][] = [
	"generating_images",
	"generating_videos",
	"assembling",
];

interface VideoItemProps {
	project: VideoListItem;
	showActions?: boolean;
}

export const VideoItem = ({ project, showActions = false }: VideoItemProps) => {
	const router = useRouter();
	const { deleteVideo } = useVideos();

	const Icon = TEMPLATE_ICONS[project.template];
	const badge = STATUS_BADGE[project.status];
	const hasThumbnail = !!project.thumbnailUrl;

	return (
		<Callout
			icon={!hasThumbnail ? Icon : undefined}
			isClickable
			showArrow={false}
			onClick={() => router.push(`/videos/${project.id}`)}
		>
			<div className="flex items-center gap-3.5">
				{hasThumbnail && (
					<div className="relative shrink-0 w-10 h-14 rounded-md overflow-hidden border border-border/40 bg-muted">
						{/* biome-ignore lint/performance/noImgElement: simple thumbnail preview */}
						<img
							src={project.thumbnailUrl}
							alt=""
							className="w-full h-full object-cover"
						/>
					</div>
				)}
				<div className="flex justify-between items-center flex-1 min-w-0">
					<div className="overflow-hidden flex-1 min-w-0">
						<div className="flex items-center gap-2 mb-0.5">
							<Badge variant={badge.variant} className="shrink-0">
								{IN_PROGRESS_STATUSES.includes(project.status) && (
									<Loader2 className="h-3 w-3 animate-spin mr-1" />
								)}
								{badge.label}
							</Badge>
						</div>
						<Typography variant="sm" className="truncate text-foreground">
							{project.prompt}
						</Typography>
						<Typography variant="sm" color="muted">
							{new Date(project.createdAt).toLocaleDateString("fr-FR", {
								day: "numeric",
								month: "long",
								year: "numeric",
							})}
						</Typography>
					</div>

					{showActions && (
						<div
							role="none"
							onClick={(e) => e.stopPropagation()}
							onKeyDown={(e) => e.stopPropagation()}
						>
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
						</div>
					)}
				</div>
			</div>
		</Callout>
	);
};
