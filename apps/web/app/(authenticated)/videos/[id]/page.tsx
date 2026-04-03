"use client";

import type { SceneStatus, VideoScene, VideoStatus } from "@framly/shared";
import {
	CheckCircle2,
	ChevronLeft,
	Download,
	ImageIcon,
	Loader2,
	Plus,
	RefreshCw,
	Sparkles,
	Video,
	XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { Typography } from "@/components/ui/Typography";
import { useVideoPolling } from "@/hooks/useVideoPolling";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";

// ─── Stepper ─────────────────────────────────────────────────────────────────

function Stepper({ status }: { status: VideoStatus }) {
	const stepIndex =
		status === "generating_images" || status === "images_ready"
			? 1
			: status === "generating_videos" ||
					status === "assembling" ||
					status === "done"
				? 2
				: 1;

	const steps = ["Scènes", "Images", "Vidéos"];

	return (
		<div className="flex items-center gap-2 text-sm">
			{steps.map((label, i) => {
				const isDone = i < stepIndex;
				const isActive = i === stepIndex;
				return (
					<div key={label} className="flex items-center gap-2">
						<div
							className={cn(
								"flex items-center gap-1.5 font-medium",
								isDone && "text-emerald-600",
								isActive && "text-primary",
								!isDone && !isActive && "text-muted-foreground",
							)}
						>
							<span
								className={cn(
									"w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
									isDone && "bg-emerald-100 text-emerald-700",
									isActive && "bg-primary/10 text-primary",
									!isDone && !isActive && "bg-muted text-muted-foreground",
								)}
							>
								{isDone ? "✓" : i + 1}
							</span>
							{label}
						</div>
						{i < steps.length - 1 && (
							<span className="text-muted-foreground/40">→</span>
						)}
					</div>
				);
			})}
		</div>
	);
}

// ─── Scene status helpers ─────────────────────────────────────────────────────

const STATUS_LABEL: Record<SceneStatus, string> = {
	pending: "En attente",
	generating_image: "Image en cours…",
	generating_video: "Vidéo en cours…",
	done: "Prête",
	error: "Erreur",
};

function SceneStatusBadge({ status }: { status: SceneStatus }) {
	const variants: Record<SceneStatus, string> = {
		pending: "bg-muted text-muted-foreground",
		generating_image: "bg-blue-500/10 text-blue-600",
		generating_video: "bg-violet-500/10 text-violet-600",
		done: "bg-emerald-500/10 text-emerald-600",
		error: "bg-destructive/10 text-destructive",
	};
	const icons: Record<SceneStatus, React.ReactNode> = {
		pending: null,
		generating_image: <Loader2 className="h-3 w-3 animate-spin" />,
		generating_video: <Loader2 className="h-3 w-3 animate-spin" />,
		done: <CheckCircle2 className="h-3 w-3" />,
		error: <XCircle className="h-3 w-3" />,
	};

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full",
				variants[status],
			)}
		>
			{icons[status]}
			{STATUS_LABEL[status]}
		</span>
	);
}

// ─── Scene card ───────────────────────────────────────────────────────────────

function SceneCard({
	scene,
	index,
	videoId,
	showRegenerateImage,
	isVideoPhase,
	onRegenerationStart,
	onRegenerationEnd,
	onPreview,
}: {
	scene: VideoScene;
	index: number;
	videoId: string;
	showRegenerateImage: boolean;
	isVideoPhase: boolean;
	onRegenerationStart: () => void;
	onRegenerationEnd: () => void;
	onPreview: (url: string, type: "image" | "video", label: string) => void;
}) {
	const [isRegenerating, setIsRegenerating] = useState(false);

	const isActive =
		isRegenerating ||
		scene.status === "generating_image" ||
		scene.status === "generating_video";

	// Règles d'affichage :
	// - Régénération en cours → "generating_image" (feedback immédiat)
	// - Phase image, status "pending" + imageUrl → "done" (image prête, vidéo pas encore lancée)
	// - Phase vidéo, status "done" sans videoUrl → "pending" (image ok, vidéo pas encore générée)
	const effectiveStatus: SceneStatus = isRegenerating
		? "generating_image"
		: !isVideoPhase && scene.status === "pending" && scene.imageUrl
			? "done"
			: isVideoPhase && scene.status === "done" && !scene.videoUrl
				? "pending"
				: scene.status;

	async function handleRegenerateImage() {
		setIsRegenerating(true);
		onRegenerationStart();
		try {
			await apiClient.post(
				`/videos/${videoId}/scenes/${index}/regenerate-image`,
				{},
			);
			setIsRegenerating(false);
			onRegenerationEnd();
		} catch {
			toast.error("Impossible de regénérer l'image.");
			setIsRegenerating(false);
			onRegenerationEnd();
		}
	}

	return (
		<div
			className={cn(
				"flex gap-4 p-4 rounded-xl border transition-all duration-300",
				isActive && "border-primary/30 bg-primary/5 shadow-sm",
				effectiveStatus === "done" &&
					"border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20",
				effectiveStatus === "error" && "border-destructive/30 bg-destructive/5",
				effectiveStatus === "pending" && "border-border bg-muted/20 opacity-60",
			)}
		>
			{/* Thumbnail — left */}
			<div className="relative shrink-0 w-18 h-32 rounded-lg overflow-hidden border border-border/60 bg-muted">
				{scene.imageUrl ? (
					// biome-ignore lint/performance/noImgElement: no Next image needed here
					<img
						src={scene.imageUrl}
						alt={`Scène ${index + 1}`}
						className="w-full h-full object-cover"
					/>
				) : (
					<div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
						{isActive ? (
							<Loader2 className="h-5 w-5 animate-spin" />
						) : (
							<ImageIcon className="h-5 w-5 opacity-40" />
						)}
					</div>
				)}

				{scene.videoUrl ? (
					<button
						type="button"
						onClick={() =>
							onPreview(scene.videoUrl as string, "video", `Scène ${index + 1}`)
						}
						title="Voir le clip"
						className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity"
					>
						<Video className="h-6 w-6 text-white" />
					</button>
				) : scene.imageUrl ? (
					<button
						type="button"
						onClick={() =>
							onPreview(scene.imageUrl as string, "image", `Scène ${index + 1}`)
						}
						title="Voir l'image"
						className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity"
					>
						<ImageIcon className="h-6 w-6 text-white" />
					</button>
				) : null}
			</div>

			{/* Content — right */}
			<div className="flex flex-col justify-between flex-1 min-w-0 py-1 gap-2">
				<div className="flex items-start justify-between gap-2">
					<Typography variant="sm" className="font-semibold text-foreground/80">
						Scène {index + 1}
					</Typography>
					<SceneStatusBadge status={effectiveStatus} />
				</div>

				{scene.narration ? (
					<Typography
						variant="sm"
						color="muted"
						className="leading-relaxed line-clamp-4 flex-1"
					>
						{scene.narration}
					</Typography>
				) : (
					<div className="flex flex-col gap-1.5 flex-1">
						<Skeleton className="h-3 w-full rounded" />
						<Skeleton className="h-3 w-4/5 rounded" />
					</div>
				)}

				{scene.errorMessage && (
					<Typography variant="xs" className="text-destructive">
						{scene.errorMessage}
					</Typography>
				)}

				{showRegenerateImage && scene.imageUrl && (
					<button
						type="button"
						onClick={handleRegenerateImage}
						disabled={isRegenerating || scene.status === "generating_image"}
						className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 w-fit"
					>
						<RefreshCw
							className={cn("h-3 w-3", isRegenerating && "animate-spin")}
						/>
						Regénérer l'image
					</button>
				)}
			</div>
		</div>
	);
}

// ─── Placeholder cards ────────────────────────────────────────────────────────

function ScenePlaceholder() {
	return (
		<div className="flex gap-4 p-4 rounded-xl border border-border bg-muted/20 opacity-50 animate-pulse">
			<div className="shrink-0 w-18 h-32 rounded-lg bg-muted" />
			<div className="flex flex-col justify-between flex-1 py-1 gap-3">
				<Skeleton className="h-4 w-16 rounded" />
				<div className="flex flex-col gap-1.5">
					<Skeleton className="h-3 w-full rounded" />
					<Skeleton className="h-3 w-3/4 rounded" />
				</div>
			</div>
		</div>
	);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VideoPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const router = useRouter();
	const { video, error, triggerPoll } = useVideoPolling(id);
	const [isValidatingImages, setIsValidatingImages] = useState(false);
	const [regeneratingCount, setRegeneratingCount] = useState(0);
	const [preview, setPreview] = useState<{
		url: string;
		type: "image" | "video";
		label: string;
	} | null>(null);

	function openPreview(url: string, type: "image" | "video", label: string) {
		setPreview({ url, type, label });
	}

	useEffect(() => {
		if (
			video?.status === "generating_videos" ||
			video?.status === "assembling" ||
			video?.status === "done"
		) {
			setIsValidatingImages(false);
		}
	}, [video?.status]);

	function handleRegenerationStart() {
		setRegeneratingCount((c) => c + 1);
		triggerPoll();
	}
	function handleRegenerationEnd() {
		setRegeneratingCount((c) => c - 1);
		triggerPoll();
	}

	function handleRetry() {
		const params = new URLSearchParams();
		if (video) {
			params.set("prompt", video.prompt);
			params.set("template", video.template);
		}
		router.push(`/videos/new?${params.toString()}`);
	}

	async function handleGenerateVideos() {
		setIsValidatingImages(true);
		try {
			await apiClient.post(`/videos/${id}/generate-videos`, {});
			triggerPoll(); // relance le polling pour suivre la génération des vidéos
		} catch {
			toast.error("Impossible de lancer la génération des vidéos.");
			setIsValidatingImages(false);
		}
	}

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center py-20 gap-3">
				<XCircle className="h-10 w-10 text-destructive" />
				<Typography variant="h3">Impossible de charger la vidéo</Typography>
				<Typography color="muted">{error}</Typography>
			</div>
		);
	}

	if (!video) {
		return (
			<div className="flex flex-col gap-4 max-w-2xl mx-auto mt-6">
				{Array.from({ length: 4 }).map((_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
					<ScenePlaceholder key={i} />
				))}
			</div>
		);
	}

	const allScenesErrored =
		video.scenes.length > 0 && video.scenes.every((s) => s.status === "error");

	// Dériver l'état depuis les données réelles des scènes,
	// pas uniquement depuis le statut vidéo (peut être en transit)
	const isVideoPhase =
		video.status === "generating_videos" || video.status === "assembling";

	const hasAnyImage = video.scenes.some((s) => s.imageUrl);
	const isImagePhase =
		video.status === "generating_images" ||
		video.status === "images_ready" ||
		(hasAnyImage &&
			!isVideoPhase &&
			video.status !== "done" &&
			video.status !== "error");

	const allImagesReady =
		video.scenes.length > 0 &&
		video.scenes.every((s) => s.imageUrl || s.status === "error");

	const imagesReady = video.scenes.filter((s) => s.imageUrl).length;
	const videosReady = video.scenes.filter((s) => s.status === "done").length;
	const total = video.scenes.length || 4;

	const scenesToRender =
		video.scenes.length > 0
			? video.scenes
			: Array.from({ length: 4 }, (_, i) => ({
					id: `placeholder_${i}`,
					order: i + 1,
					narration: "",
					imagePrompt: "",
					duration: 5 as const,
					imageUrl: null,
					videoUrl: null,
					status: "pending" as SceneStatus,
					errorMessage: null,
				}));

	// ─── Layout "done" ───────────────────────────────────────────────────────────
	if (video.status === "done") {
		return (
			<div className="flex flex-col gap-6 max-w-2xl mx-auto">
				<div className="flex items-center gap-2">
					<Stepper status={video.status} />
					<CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
				</div>

				{/* Player */}
				{video.finalVideoUrl ? (
					<div className="flex flex-col gap-3">
						<video
							src={video.finalVideoUrl}
							controls
							autoPlay
							loop
							className="w-full rounded-2xl border shadow-sm"
						>
							<track kind="captions" />
						</video>
						<div className="flex gap-2">
							<Button
								variant="outline"
								leftIcon={Plus}
								onClick={() => router.push("/videos/new")}
								className="flex-1"
							>
								Nouvelle vidéo
							</Button>
							<a
								href={video.finalVideoUrl}
								download
								target="_blank"
								rel="noreferrer"
								className="flex-1"
							>
								<Button leftIcon={Download} className="w-full">
									Télécharger
								</Button>
							</a>
						</div>
					</div>
				) : (
					<div className="flex flex-col items-center gap-3 p-8 rounded-2xl border border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20 text-center">
						<CheckCircle2 className="h-8 w-8 text-emerald-500" />
						<Typography variant="h3">Vidéo générée</Typography>
						<Typography color="muted" variant="sm">
							La vidéo finale n'a pas pu être assemblée.
						</Typography>
						<Button leftIcon={Plus} onClick={() => router.push("/videos/new")}>
							Nouvelle vidéo
						</Button>
					</div>
				)}

				{/* Scènes — secondaires */}
				<details className="group">
					<summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors list-none flex items-center gap-1.5">
						<span className="group-open:rotate-90 inline-block transition-transform">
							›
						</span>
						Voir les {video.scenes.length} scènes
					</summary>
					<div className="flex flex-col gap-3 mt-3">
						{video.scenes.map((scene, i) => (
							<SceneCard
								key={scene.id}
								scene={scene}
								index={i}
								videoId={id}
								showRegenerateImage={false}
								isVideoPhase={false}
								onRegenerationStart={handleRegenerationStart}
								onRegenerationEnd={handleRegenerationEnd}
								onPreview={openPreview}
							/>
						))}
					</div>
				</details>

				<MediaPreviewModal preview={preview} onClose={() => setPreview(null)} />
			</div>
		);
	}

	// ─── Layout en cours / erreur ─────────────────────────────────────────────────
	return (
		<div className="flex flex-col gap-6 max-w-2xl mx-auto">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex flex-col gap-1">
					<Stepper status={video.status} />
					<Typography variant="h3" className="mt-1">
						{isVideoPhase &&
							video.status === "generating_videos" &&
							"Génération des vidéos…"}
						{video.status === "assembling" && "Assemblage final…"}
						{video.status === "error" && "Génération échouée"}
						{isImagePhase &&
							allImagesReady &&
							"Images prêtes — valide pour continuer"}
						{isImagePhase && !allImagesReady && "Génération des images…"}
						{!isImagePhase &&
							!isVideoPhase &&
							video.status !== "error" &&
							"Démarrage…"}
					</Typography>
					{isImagePhase && (
						<Typography variant="sm" color="muted">
							{imagesReady}/{total} images générées
						</Typography>
					)}
					{isVideoPhase && (
						<Typography variant="sm" color="muted">
							{videosReady}/{total} vidéos prêtes
						</Typography>
					)}
				</div>

				{isImagePhase && !allImagesReady && (
					<Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
				)}
				{isVideoPhase && (
					<Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
				)}
				{video.status === "error" && (
					<XCircle className="h-5 w-5 text-destructive shrink-0" />
				)}
			</div>

			{/* Scene list */}
			<div className="flex flex-col gap-3">
				{scenesToRender.map((scene, i) => (
					<SceneCard
						key={scene.id}
						scene={scene}
						index={i}
						videoId={id}
						showRegenerateImage={isImagePhase}
						isVideoPhase={isVideoPhase}
						onRegenerationStart={handleRegenerationStart}
						onRegenerationEnd={handleRegenerationEnd}
						onPreview={openPreview}
					/>
				))}
			</div>

			{/* Bouton Continuer — visible dès que toutes les images sont prêtes */}
			{isImagePhase && allImagesReady && !isValidatingImages && (
				<div className="flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20">
					<Typography variant="sm" color="muted">
						{regeneratingCount > 0
							? "Régénération en cours…"
							: "Regénère les images qui ne te conviennent pas."}
					</Typography>
					<Button
						onClick={handleGenerateVideos}
						rightIcon={Sparkles}
						disabled={regeneratingCount > 0}
					>
						Continuer → Générer les vidéos
					</Button>
				</div>
			)}
			{isImagePhase && allImagesReady && isValidatingImages && (
				<div className="flex items-center justify-center gap-2 p-4 rounded-xl border border-border bg-muted/20">
					<Loader2 className="h-4 w-4 animate-spin" />
					<Typography variant="sm" color="muted">
						Lancement de la génération…
					</Typography>
				</div>
			)}

			{allScenesErrored && (
				<div className="flex items-center justify-between p-4 rounded-xl border border-destructive/30 bg-destructive/5">
					<Typography variant="sm" className="text-destructive">
						Toutes les scènes ont échoué.
					</Typography>
					<Button
						variant="outline"
						size="sm"
						leftIcon={ChevronLeft}
						onClick={handleRetry}
					>
						Modifier le prompt
					</Button>
				</div>
			)}
			{!allScenesErrored && video.errorMessage && (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
					<Typography variant="sm" className="text-destructive">
						{video.errorMessage}
					</Typography>
				</div>
			)}

			<MediaPreviewModal preview={preview} onClose={() => setPreview(null)} />
		</div>
	);
}

// ─── Media preview modal ──────────────────────────────────────────────────────

function MediaPreviewModal({
	preview,
	onClose,
}: {
	preview: { url: string; type: "image" | "video"; label: string } | null;
	onClose: () => void;
}) {
	return (
		<Dialog open={preview !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-w-3xl p-0 overflow-hidden bg-black border-0">
				{preview?.type === "video" ? (
					// biome-ignore lint/a11y/useMediaCaption: preview modal
					<video
						src={preview.url}
						controls
						loop
						autoPlay
						className="w-full max-h-[80vh] object-contain"
					/>
				) : preview?.type === "image" ? (
					// biome-ignore lint/performance/noImgElement: preview modal
					<img
						src={preview.url}
						alt={preview.label}
						className="w-full max-h-[80vh] object-contain"
					/>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
