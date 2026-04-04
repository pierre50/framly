"use client";

import type { DecomposedScene, VideoStatus } from "@framly/shared";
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
import { usePreviewAudio } from "@/components/dashboard/hooks/usePreviewAudio";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import { SceneCard } from "@/components/videos/SceneCard";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { VideoStepHeader } from "@/components/videos/VideoStepHeader";
import { useVideoPolling } from "@/hooks/useVideoPolling";
import { apiClient } from "@/lib/api-client";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function stepperActiveIndex(status: VideoStatus): number {
	if (status === "pending") return 1;
	if (status === "generating_audio" || status === "audio_ready") return 2;
	if (status === "generating_images" || status === "images_ready") return 3;
	if (status === "generating_videos" || status === "videos_ready") return 4;
	if (status === "assembling") return 5;
	if (status === "done") return 6;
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
	const { generateAudio, generatingIds } = usePreviewAudio();
	const [isValidatingImages, setIsValidatingImages] = useState(false);
	const [isStartingAssembly, setIsStartingAssembly] = useState(false);
	const [isLaunchingImages, setIsLaunchingImages] = useState(false);
	const [regeneratingCount, setRegeneratingCount] = useState(0);
	const [pendingScenes, setPendingScenes] = useState<DecomposedScene[] | null>(
		null,
	);
	const [preview, setPreview] = useState<{
		url: string;
		type: "image" | "video";
		label: string;
	} | null>(null);

	// Initialise pendingScenes depuis les scènes de la vidéo dès qu'elles arrivent
	useEffect(() => {
		if (
			video?.status === "pending" &&
			video.scenes.length > 0 &&
			!pendingScenes
		) {
			setPendingScenes(
				video.scenes.map((s) => ({
					id: s.id,
					order: s.order,
					narration: s.narration,
					imagePrompt: s.imagePrompt,
					duration: s.duration ?? 5,
					audioUrl: s.audioUrl ?? null,
					audioDurationSeconds: s.audioDurationSeconds ?? null,
					narrationFitStatus: s.narrationFitStatus ?? null,
					narrationFitAttempts: s.narrationFitAttempts ?? null,
				})),
			);
		}
	}, [video, pendingScenes]);

	function openPreview(url: string, type: "image" | "video", label: string) {
		setPreview({ url, type, label });
	}

	useEffect(() => {
		if (
			video?.status === "generating_audio" ||
			video?.status === "audio_ready" ||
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

	useEffect(() => {
		if (video?.status === "generating_images") {
			setIsLaunchingImages(false);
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

	function updatePendingScene(index: number, updated: DecomposedScene) {
		setPendingScenes(
			(prev) => prev?.map((s, i) => (i === index ? updated : s)) ?? null,
		);
	}

	function updatePendingScenesAudio(
		results: {
			audioDurationSeconds: number;
			audioUrl: string;
			id: string;
			narration: string;
			narrationFitAttempts: number;
			narrationFitStatus: "ok" | "too_short" | "too_long";
		}[],
	) {
		setPendingScenes(
			(prev) =>
				prev?.map((scene) => {
					const match = results.find((result) => result.id === scene.id);
					return match
						? {
								...scene,
								narration: match.narration,
								audioUrl: match.audioUrl,
								audioDurationSeconds: match.audioDurationSeconds,
								narrationFitAttempts: match.narrationFitAttempts,
								narrationFitStatus: match.narrationFitStatus,
							}
						: scene;
				}) ?? null,
		);
	}

	async function handleGenerateAudio(index: number) {
		if (!pendingScenes) return;
		const scene = pendingScenes[index];
		if (!scene) return;
		const results = await generateAudio([
			{ id: scene.id, narration: scene.narration, duration: scene.duration },
		]);
		if (results?.[0]) {
			updatePendingScene(index, {
				...scene,
				narration: results[0].narration,
				audioUrl: results[0].audioUrl,
				audioDurationSeconds: results[0].audioDurationSeconds,
				narrationFitAttempts: results[0].narrationFitAttempts,
				narrationFitStatus: results[0].narrationFitStatus,
			});
		}
	}

	async function handleGenerateAllAudio() {
		if (!pendingScenes) return;

		const scenesWithoutAudio = pendingScenes
			.filter((scene) => !scene.audioUrl)
			.map((scene) => ({
				id: scene.id,
				narration: scene.narration,
				duration: scene.duration,
			}));

		if (scenesWithoutAudio.length === 0) return;

		const results = await generateAudio(scenesWithoutAudio);
		if (!results) return;

		updatePendingScenesAudio(results);
	}

	async function handleGenerateImages() {
		setIsLaunchingImages(true);
		try {
			// Sauvegarde les scènes éditées avant de lancer
			if (pendingScenes) {
				await apiClient.patch(`/videos/${id}/scenes`, {
					scenes: pendingScenes,
				});
			}
			await apiClient.post(`/videos/${id}/generate-images`, {});
			triggerPoll();
		} catch {
			toast.error("Impossible de lancer la génération des images.");
			setIsLaunchingImages(false);
		}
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
	const allPendingAudioReady =
		pendingScenes !== null &&
		pendingScenes.length > 0 &&
		pendingScenes.every((scene) => !!scene.audioUrl);
	const missingPendingAudioCount = pendingScenes
		? pendingScenes.filter((scene) => !scene.audioUrl).length
		: 0;

	const isGeneratingVideos = video.status === "generating_videos";
	const isVideosReady = video.status === "videos_ready";
	const isVideoRelatedPhase = isGeneratingVideos || isVideosReady;
	const isAssemblyPhase = video.status === "assembling";
	const isAudioPhase =
		video.status === "generating_audio" || video.status === "audio_ready";
	const isPending = video.status === "pending";

	const hasAnyImage = video.scenes.some((s) => s.imageUrl);
	const isImagePhase =
		video.status === "generating_images" ||
		video.status === "images_ready" ||
		(hasAnyImage &&
			!isAudioPhase &&
			!isVideoRelatedPhase &&
			!isAssemblyPhase &&
			video.status !== "done" &&
			video.status !== "error");

	const allAudioReady =
		video.scenes.length > 0 &&
		video.scenes.every((s) => s.audioUrl || s.status === "error");

	const allImagesReady =
		video.scenes.length > 0 &&
		video.scenes.every((s) => s.imageUrl || s.status === "error");

	const audioReady = video.scenes.filter((s) => s.audioUrl).length;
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

	// ─── Layout "pending" — validation scènes + audio ─────────────────────────────
	if (isPending) {
		return (
			<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
				<div className="w-full max-w-2xl flex flex-col gap-6">
					<VideoStepHeader
						activeIndex={1}
						title="Valide tes scènes"
						subtitle="Modifie les narrations et la durée de chaque scène, puis prépare les voix avant de générer les images."
					/>

					<div className="flex flex-col gap-3">
						{(pendingScenes ?? []).map((scene, i) => (
							<SceneEditor
								key={scene.id}
								scene={scene}
								index={i}
								isGeneratingAudio={generatingIds.has(scene.id)}
								onChange={(updated) => updatePendingScene(i, updated)}
								onGenerateAudio={() => handleGenerateAudio(i)}
							/>
						))}
					</div>

					{missingPendingAudioCount > 0 ? (
						<VideoPhaseNotice
							action={
								<Button
									variant="outline"
									onClick={handleGenerateAllAudio}
									disabled={generatingIds.size > 0}
									loading={generatingIds.size > 0}
								>
									Générer les {missingPendingAudioCount} voix manquantes
								</Button>
							}
						>
							<Typography variant="sm" color="muted">
								Les voix servent de validation côté scène. On bloque la suite
								tant qu'elles ne sont pas toutes prêtes.
							</Typography>
						</VideoPhaseNotice>
					) : null}

					<div className="flex items-center justify-between pt-2 border-t">
						<Button
							variant="ghost"
							onClick={handleRetry}
							leftIcon={ChevronLeft}
						>
							Modifier le prompt
						</Button>
						{!isLaunchingImages ? (
							<Button
								rightIcon={Sparkles}
								disabled={generatingIds.size > 0 || !allPendingAudioReady}
								onClick={handleGenerateImages}
							>
								Générer les images →
							</Button>
						) : (
							<Button disabled>
								<Loader2 className="h-4 w-4 animate-spin mr-2" />
								Lancement…
							</Button>
						)}
					</div>
				</div>
			</div>
		);
	}

	// ─── Layout "assemblage" ──────────────────────────────────────────────────────
	if (isStartingAssembly || isAssemblyPhase) {
		return (
			<div className="flex flex-col gap-6 max-w-2xl mx-auto">
				<VideoStepHeader
					activeIndex={5}
					title="Assemblage en cours…"
					subtitle="On assemble tes scènes en une vidéo finale. Ça peut prendre quelques minutes."
					trailing={<Loader2 className="h-5 w-5 animate-spin text-primary" />}
				/>
				<div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
					<Loader2 className="h-12 w-12 animate-spin text-primary" />
				</div>
			</div>
		);
	}

	// ─── Layout "done" ───────────────────────────────────────────────────────────
	if (video.status === "done") {
		return (
			<div className="flex flex-col gap-6 max-w-2xl mx-auto">
				<VideoStepHeader
					activeIndex={stepperActiveIndex(video.status)}
					title="Vidéo prête"
					trailing={<CheckCircle2 className="h-5 w-5 text-emerald-500" />}
				/>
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
								Nouvelle vidéo;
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

	// ─── Layout en cours / erreur ─────────────────────────────────────────────────
	return (
		<div className="flex flex-col gap-6 max-w-2xl mx-auto">
			<VideoStepHeader
				activeIndex={isStartingAssembly ? 5 : stepperActiveIndex(video.status)}
				title={
					isAudioPhase && allAudioReady
						? "Voix prêtes"
						: isAudioPhase && !allAudioReady
							? "Génération des voix…"
							: isGeneratingVideos
								? "Génération des vidéos…"
								: isVideosReady
									? "Vidéos prêtes — lance l'assemblage"
									: video.status === "error"
										? "Génération échouée"
										: isImagePhase && allImagesReady
											? "Images prêtes — valide pour continuer"
											: isImagePhase && !allImagesReady
												? "Génération des images…"
												: "Démarrage…"
				}
				subtitle={
					isImagePhase
						? `${imagesReady}/${total} images générées`
						: isAudioPhase
							? `${audioReady}/${total} voix prêtes`
							: isGeneratingVideos
								? `${videosReady}/${total} vidéos prêtes`
								: isVideosReady
									? `${videosReady}/${total} vidéos générées`
									: undefined
				}
				trailing={
					isAudioPhase && !allAudioReady ? (
						<Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
					) : isImagePhase && !allImagesReady ? (
						<Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
					) : isGeneratingVideos ? (
						<Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />
					) : video.status === "error" ? (
						<XCircle className="h-5 w-5 text-destructive shrink-0" />
					) : undefined
				}
			/>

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

			{isAudioPhase && (
				<VideoPhaseNotice centered>
					<Loader2 className="h-4 w-4 animate-spin" />
					<Typography variant="sm" color="muted">
						Préparation des voix off avant la génération des images…
					</Typography>
				</VideoPhaseNotice>
			)}

			{isImagePhase && allImagesReady && !isValidatingImages && (
				<VideoPhaseNotice
					tone="success"
					action={
						<Button
							rightIcon={Sparkles}
							disabled={regeneratingCount > 0}
							onClick={handleGenerateVideos}
						>
							Continuer → Générer les vidéos
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						{regeneratingCount > 0
							? "Régénération en cours…"
							: "Regénère les images qui ne te conviennent pas."}
					</Typography>
				</VideoPhaseNotice>
			)}
			{isImagePhase && allImagesReady && isValidatingImages && (
				<VideoPhaseNotice centered>
					<Loader2 className="h-4 w-4 animate-spin" />
					<Typography variant="sm" color="muted">
						Lancement de la génération…
					</Typography>
				</VideoPhaseNotice>
			)}

			{isVideosReady && !isStartingAssembly && (
				<VideoPhaseNotice
					tone="success"
					action={
						<Button rightIcon={Sparkles} onClick={handleAssemble}>
							Lancer l'assemblage →
						</Button>
					}
				>
					<Typography variant="sm" color="muted">
						Clique sur une vidéo pour la prévisualiser avant d'assembler.
					</Typography>
				</VideoPhaseNotice>
			)}
			{isStartingAssembly && (
				<VideoPhaseNotice centered>
					<Loader2 className="h-4 w-4 animate-spin" />
					<Typography variant="sm" color="muted">
						Lancement de l'assemblage…
					</Typography>
				</VideoPhaseNotice>
			)}

			{allScenesErrored && (
				<VideoPhaseNotice
					tone="danger"
					action={
						<Button
							variant="outline"
							size="sm"
							leftIcon={ChevronLeft}
							onClick={handleRetry}
						>
							Modifier le prompt
						</Button>
					}
				>
					<Typography variant="sm" className="text-destructive">
						Toutes les scènes ont échoué.
					</Typography>
				</VideoPhaseNotice>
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
