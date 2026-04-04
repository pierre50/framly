"use client";

import type { VideoStatus } from "@framly/shared";
import {
	CheckCircle2,
	ChevronLeft,
	Download,
	Loader2,
	Plus,
	RefreshCw,
	Sparkles,
	XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import { SceneCard } from "@/components/videos/SceneCard";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { VideoStepHeader } from "@/components/videos/VideoStepHeader";
import { useVideoPolling } from "@/hooks/useVideoPolling";
import { apiClient } from "@/lib/api-client";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function stepperActiveIndex(status: VideoStatus): number {
	if (status === "generating_images" || status === "images_ready") return 1;
	if (status === "generating_videos" || status === "videos_ready") return 2;
	if (status === "assembling" || status === "done") return 3;
	return 1;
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
	const [isStartingAssembly, setIsStartingAssembly] = useState(false);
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
			video?.status === "videos_ready" ||
			video?.status === "assembling" ||
			video?.status === "done"
		) {
			setIsValidatingImages(false);
		}
	}, [video?.status]);

	useEffect(() => {
		if (video?.status === "assembling" || video?.status === "done") {
			setIsStartingAssembly(false);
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
			triggerPoll();
		} catch {
			toast.error("Impossible de lancer la génération des vidéos.");
			setIsValidatingImages(false);
		}
	}

	async function handleAssemble() {
		setIsStartingAssembly(true);
		try {
			await apiClient.post(`/videos/${id}/assemble`, {});
			triggerPoll();
		} catch {
			toast.error("Impossible de lancer l'assemblage.");
			setIsStartingAssembly(false);
		}
	}

	const [isRetryingAssembly, setIsRetryingAssembly] = useState(false);

	async function handleRetryAssembly() {
		setIsRetryingAssembly(true);
		try {
			await apiClient.post(`/videos/${id}/retry-assembly`, {});
			triggerPoll();
		} catch {
			toast.error("Impossible de relancer l'assemblage.");
			setIsRetryingAssembly(false);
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

	const isGeneratingVideos = video.status === "generating_videos";
	const isVideosReady = video.status === "videos_ready";
	const isVideoRelatedPhase = isGeneratingVideos || isVideosReady;
	const isAssemblyPhase = video.status === "assembling";

	const hasAnyImage = video.scenes.some((s) => s.imageUrl);
	const isImagePhase =
		video.status === "generating_images" ||
		video.status === "images_ready" ||
		(hasAnyImage &&
			!isVideoRelatedPhase &&
			!isAssemblyPhase &&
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
					status: "pending" as const,
					errorMessage: null,
				}));

	// ─── Layout "done" ───────────────────────────────────────────────────────────
	if (video.status === "done") {
		return (
			<div className="flex flex-col gap-6 max-w-2xl mx-auto">
				<VideoStepHeader
					activeIndex={stepperActiveIndex(video.status)}
					title="Vidéo prête !"
					icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
				/>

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
							>
								<Button leftIcon={Download}>Télécharger</Button>
							</a>
						</div>
					</div>
				) : (
					<div className="flex flex-col items-center gap-3 p-8 rounded-2xl border border-destructive/30 bg-destructive/5 text-center">
						<XCircle className="h-8 w-8 text-destructive" />
						<Typography variant="h3">Assemblage échoué</Typography>
						<Typography color="muted" variant="sm">
							Les scènes ont été générées mais la vidéo finale n'a pas pu être
							assemblée.
						</Typography>
						<div className="flex gap-2">
							<Button
								variant="outline"
								leftIcon={Plus}
								onClick={() => router.push("/videos/new")}
							>
								Nouvelle vidéo
							</Button>
							<Button
								leftIcon={isRetryingAssembly ? undefined : RefreshCw}
								onClick={handleRetryAssembly}
								disabled={isRetryingAssembly}
							>
								{isRetryingAssembly ? (
									<>
										<Loader2 className="h-4 w-4 animate-spin mr-2" />
										Assemblage…
									</>
								) : (
									"Réessayer l'assemblage"
								)}
							</Button>
						</div>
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
								showRegenerateVideo={false}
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

	// ─── Layout en cours / erreur / assemblage ───────────────────────────────────
	const stepTitle =
		isStartingAssembly || isAssemblyPhase
			? "Assemblage en cours…"
			: isGeneratingVideos
				? "Génération des vidéos…"
				: isVideosReady
					? "Vidéos prêtes — lance l'assemblage"
					: video.status === "error"
						? "Génération échouée"
						: isImagePhase && allImagesReady
							? "Images prêtes — valide pour continuer"
							: isImagePhase
								? "Génération des images…"
								: "Démarrage…";

	const stepSubtitle =
		isStartingAssembly || isAssemblyPhase
			? "On assemble tes scènes en une vidéo finale."
			: isImagePhase
				? `${imagesReady}/${total} images générées`
				: isGeneratingVideos
					? `${videosReady}/${total} vidéos prêtes`
					: isVideosReady
						? `${videosReady}/${total} vidéos générées`
						: undefined;

	const stepIcon =
		(isImagePhase && !allImagesReady) ||
		isGeneratingVideos ||
		isAssemblyPhase ||
		isStartingAssembly ? (
			<Loader2 className="h-5 w-5 animate-spin text-primary" />
		) : video.status === "error" ? (
			<XCircle className="h-5 w-5 text-destructive" />
		) : undefined;

	return (
		<div className="flex flex-col gap-6 max-w-2xl mx-auto">
			{/* Header */}
			<VideoStepHeader
				activeIndex={
					isStartingAssembly || isAssemblyPhase
						? 3
						: stepperActiveIndex(video.status)
				}
				title={stepTitle}
				subtitle={stepSubtitle}
				icon={stepIcon}
			/>

			{/* Scene list */}
			<div className="flex flex-col gap-3">
				{scenesToRender.map((scene, i) => (
					<SceneCard
						key={scene.id}
						scene={scene}
						index={i}
						videoId={id}
						showRegenerateImage={isImagePhase}
						showRegenerateVideo={isVideosReady}
						isVideoPhase={isVideoRelatedPhase}
						onRegenerationStart={handleRegenerationStart}
						onRegenerationEnd={handleRegenerationEnd}
						onPreview={openPreview}
					/>
				))}
			</div>

			{/* Bouton Continuer → Vidéos */}
			{isImagePhase && allImagesReady && !isValidatingImages && (
				<div className="flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20">
					<Typography variant="sm" color="muted">
						{regeneratingCount > 0
							? "Régénération en cours…"
							: "Regénère les images qui ne te conviennent pas."}
					</Typography>
					<Button
						rightIcon={Sparkles}
						disabled={regeneratingCount > 0}
						onClick={handleGenerateVideos}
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

			{/* Bouton Lancer l'assemblage */}
			{isVideosReady && !isStartingAssembly && (
				<div className="flex items-center justify-between p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20">
					<Typography variant="sm" color="muted">
						Clique sur une vidéo pour la prévisualiser avant d'assembler.
					</Typography>
					<Button rightIcon={Sparkles} onClick={handleAssemble}>
						Lancer l'assemblage →
					</Button>
				</div>
			)}
			{(isStartingAssembly || isAssemblyPhase) && (
				<div className="flex items-center justify-center gap-2 p-4 rounded-xl border border-border bg-muted/20">
					<Loader2 className="h-4 w-4 animate-spin" />
					<Typography variant="sm" color="muted">
						{isStartingAssembly
							? "Lancement de l'assemblage…"
							: "Assemblage en cours, ça peut prendre quelques minutes…"}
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
