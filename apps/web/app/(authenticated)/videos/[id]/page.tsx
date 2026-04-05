"use client";

import {
	type DecomposedScene,
	normalizeVideoVisualStyle,
	type TargetDurationOption,
	VIDEO_GENERATION_CANCEL_REQUESTED,
	type Video,
	type VideoLastVisitedStep,
	type VideoStatus,
} from "@framly/shared";
import { XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { MediaPreviewModal } from "@/components/videos/MediaPreviewModal";
import { ScenePlaceholder } from "@/components/videos/ScenePlaceholder";
import { AssemblyStep } from "@/components/videos/steps/AssemblyStep";
import { FinalVideoStep } from "@/components/videos/steps/FinalVideoStep";
import { ImagesStep } from "@/components/videos/steps/ImagesStep";
import { VideosStep } from "@/components/videos/steps/VideosStep";
import { VoicesStep } from "@/components/videos/steps/VoicesStep";
import {
	VideoSetupForm,
	type VideoSetupValues,
} from "@/components/videos/VideoSetupForm";
import { VideoStepHeader } from "@/components/videos/VideoStepHeader";
import { useVideoPolling } from "@/hooks/useVideoPolling";
import { apiClient } from "@/lib/api-client";

type VideoStep = 0 | 1 | 2 | 3 | 4 | 5;
const TARGET_DURATION_PRESETS: TargetDurationOption[] = [15, 30, 45, 60];

function inferTargetDurationSeconds(video: Video): TargetDurationOption {
	const explicitDuration = video.targetDurationSeconds;
	if (explicitDuration && TARGET_DURATION_PRESETS.includes(explicitDuration)) {
		return explicitDuration;
	}

	const totalDuration = video.scenes.reduce(
		(sum, scene) => sum + (scene.duration ?? 5),
		0,
	);

	return TARGET_DURATION_PRESETS.reduce((closest, current) =>
		Math.abs(current - totalDuration) < Math.abs(closest - totalDuration)
			? current
			: closest,
	);
}

function toDecomposedScene(scene: Video["scenes"][number]): DecomposedScene {
	return {
		id: scene.id,
		order: scene.order,
		narration: scene.narration,
		imagePrompt: scene.imagePrompt,
		videoPrompt: scene.videoPrompt,
		duration: scene.duration ?? 5,
		audioUrl: scene.audioUrl ?? null,
		audioDurationSeconds: scene.audioDurationSeconds ?? null,
		narrationFitStatus: scene.narrationFitStatus ?? null,
		narrationFitAttempts: scene.narrationFitAttempts ?? null,
	};
}

function getUnlockedStep(
	video: Video,
	hasPendingAudioReady: boolean,
): VideoStep {
	if (video.status === "done") return 5;
	if (video.status === "assembling") return 4;
	if (
		video.status === "generating_videos" ||
		video.status === "videos_ready" ||
		video.scenes.some(
			(scene) =>
				scene.status === "generating_video" ||
				scene.status === "done" ||
				!!scene.videoUrl,
		)
	) {
		return 3;
	}
	if (
		video.status === "images_ready" ||
		(video.scenes.length > 0 &&
			video.scenes.every(
				(scene) => !!scene.imageUrl || scene.status === "error",
			))
	) {
		return 3;
	}
	if (
		video.status === "generating_audio" ||
		video.status === "audio_ready" ||
		video.status === "generating_images" ||
		video.scenes.some(
			(scene) =>
				scene.status === "generating_audio" ||
				scene.status === "generating_image" ||
				!!scene.imageUrl,
		)
	) {
		return 2;
	}

	return hasPendingAudioReady ? 2 : 1;
}

function getStepMeta(
	step: VideoStep,
	status: VideoStatus,
	hasNarration: boolean,
	counts: {
		audioReady: number;
		imagesReady: number;
		total: number;
		videosReady: number;
	},
) {
	switch (step) {
		case 1:
			return {
				activeIndex: 1,
				title: hasNarration ? "Scenes et voix" : "Scenes",
				subtitle: hasNarration
					? "Valide chaque scene avec sa voix avant de lancer les images."
					: "Relis les scenes puis lance directement les images.",
			};
		case 2:
			return {
				activeIndex: 2,
				title:
					status === "images_ready"
						? "Images pretes"
						: status === "generating_images"
							? "Generation des images..."
							: "Preparation des images...",
				subtitle: `${counts.imagesReady}/${counts.total} images generees`,
			};
		case 3:
			return {
				activeIndex: 3,
				title:
					status === "videos_ready"
						? "Videos pretes"
						: "Generation des videos...",
				subtitle: `${counts.videosReady}/${counts.total} videos pretes`,
			};
		case 4:
			return {
				activeIndex: 4,
				title:
					status === "done" ? "Assemblage termine" : "Assemblage en cours...",
				subtitle:
					status === "done"
						? "La video finale est disponible."
						: "On assemble tes scenes en une video finale.",
			};
		case 5:
			return {
				activeIndex: 5,
				title: "Video prete",
				subtitle: undefined,
			};
	}

	return {
		activeIndex: 1,
		title: "Scenes et voix",
		subtitle: undefined,
	};
}

export default function VideoPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const router = useRouter();
	const { video, error, triggerPoll } = useVideoPolling(id);
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();
	const [isGeneratingAllAudio, setIsGeneratingAllAudio] = useState(false);
	const [optimisticAudioGeneratingIds, setOptimisticAudioGeneratingIds] =
		useState<Set<string>>(new Set());
	const [globalAudioTargetIds, setGlobalAudioTargetIds] =
		useState<Set<string> | null>(null);
	const [isStartingAssembly, setIsStartingAssembly] = useState(false);
	const [isRetryingAssembly, setIsRetryingAssembly] = useState(false);
	const [regeneratingCount, setRegeneratingCount] = useState(0);
	const [isGeneratingMissingImages, setIsGeneratingMissingImages] =
		useState(false);
	const [isGeneratingMissingVideos, setIsGeneratingMissingVideos] =
		useState(false);
	const [isCancellingGeneration, setIsCancellingGeneration] = useState(false);
	const [
		optimisticImageGeneratingIndexes,
		setOptimisticImageGeneratingIndexes,
	] = useState<Set<number>>(new Set());
	const [
		optimisticVideoGeneratingIndexes,
		setOptimisticVideoGeneratingIndexes,
	] = useState<Set<number>>(new Set());
	const [displayStep, setDisplayStep] = useState<VideoStep>(1);
	const [lastVisitedStep, setLastVisitedStep] =
		useState<Exclude<VideoStep, 0>>(1);
	const [pendingScenes, setPendingScenes] = useState<DecomposedScene[] | null>(
		null,
	);
	const [imagePrompts, setImagePrompts] = useState<string[]>([]);
	const [videoPrompts, setVideoPrompts] = useState<string[]>([]);
	const [preview, setPreview] = useState<{
		url: string;
		type: "image" | "video";
		label: string;
	} | null>(null);
	const imageBatchCancelRequestedRef = useRef(false);
	const videoBatchCancelRequestedRef = useRef(false);
	const hydratedStepVideoIdRef = useRef<string | null>(null);
	const persistedLastVisitedStepRef = useRef<VideoLastVisitedStep | null>(null);
	const skipNextStepPersistRef = useRef(false);

	useEffect(() => {
		if (
			video?.status === "pending" &&
			video.scenes.length > 0 &&
			!pendingScenes
		) {
			setPendingScenes(video.scenes.map(toDecomposedScene));
		}
	}, [video, pendingScenes]);

	useEffect(() => {
		if (!video) return;
		if (
			video.status !== "pending" ||
			video.scenes.some(
				(scene) =>
					!!scene.audioUrl ||
					scene.status === "generating_audio" ||
					scene.status === "error",
			)
		) {
			setPendingScenes(video.scenes.map(toDecomposedScene));
		}
	}, [video]);

	useEffect(() => {
		if (!video) return;
		setImagePrompts(video.scenes.map((scene) => scene.imagePrompt));
		setVideoPrompts(video.scenes.map((scene) => scene.videoPrompt));
	}, [video]);

	useEffect(() => {
		if (video?.status === "assembling" || video?.status === "done") {
			setIsStartingAssembly(false);
		}
	}, [video?.status]);

	useEffect(() => {
		if (displayStep === 4 && video?.status === "done" && video.finalVideoUrl) {
			setDisplayStep(5);
		}
	}, [displayStep, video?.finalVideoUrl, video?.status]);

	useEffect(() => {
		if (!video) return;

		setOptimisticAudioGeneratingIds((current) => {
			if (video.status !== "generating_audio") {
				return current.size === 0 ? current : new Set<string>();
			}

			const next = new Set<string>();
			for (const id of current) {
				const scene = video.scenes.find((item) => item.id === id);
				if (!scene) continue;
				if (!scene.audioUrl && scene.status !== "error") {
					next.add(id);
				}
			}
			return next.size === current.size &&
				Array.from(next).every((id) => current.has(id))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!video) return;

		setOptimisticImageGeneratingIndexes((current) => {
			if (current.size === 0) return current;

			const next = new Set<number>();
			for (const index of current) {
				const scene = video.scenes[index];
				if (!scene) continue;
				if (
					scene.status !== "generating_image" &&
					scene.status !== "pending" &&
					scene.status !== "error"
				) {
					next.add(index);
				}
			}

			return next.size === current.size &&
				Array.from(next).every((index) => current.has(index))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!video) return;

		setOptimisticVideoGeneratingIndexes((current) => {
			if (current.size === 0) return current;

			const next = new Set<number>();
			for (const index of current) {
				const scene = video.scenes[index];
				if (!scene) continue;
				if (
					scene.status !== "generating_video" &&
					scene.status !== "done" &&
					scene.status !== "error"
				) {
					next.add(index);
				}
			}

			return next.size === current.size &&
				Array.from(next).every((index) => current.has(index))
				? current
				: next;
		});
	}, [video]);

	useEffect(() => {
		if (!globalAudioTargetIds || video?.status === "generating_audio") return;
		setIsGeneratingAllAudio(false);
		setGlobalAudioTargetIds(null);
	}, [globalAudioTargetIds, video?.status]);

	useEffect(() => {
		if (!video || !globalAudioTargetIds) return;

		const isGlobalAudioFinished = Array.from(globalAudioTargetIds).every(
			(id) => {
				const scene = video.scenes.find((item) => item.id === id);
				return !scene || !!scene.audioUrl || scene.status === "error";
			},
		);

		if (isGlobalAudioFinished) {
			setIsGeneratingAllAudio(false);
			setGlobalAudioTargetIds(null);
		}
	}, [globalAudioTargetIds, video]);

	function openPreview(url: string, type: "image" | "video", label: string) {
		setPreview({ url, type, label });
	}

	function handleRetry() {
		setDisplayStep(0);
	}

	function updatePendingScene(index: number, updated: DecomposedScene) {
		setPendingScenes(
			(previousScenes) =>
				previousScenes?.map((scene, sceneIndex) =>
					sceneIndex === index ? updated : scene,
				) ?? null,
		);
	}

	async function handleGenerateAudio(index: number) {
		if (!pendingScenes) return;
		const scene = pendingScenes[index];
		if (!scene) return;

		setOptimisticAudioGeneratingIds((current) =>
			new Set(current).add(scene.id),
		);

		try {
			await apiClient.patch(`/videos/${id}/scenes`, { scenes: pendingScenes });
			await apiClient.post(`/videos/${id}/generate-audio`, {
				sceneIds: [scene.id],
			});
			triggerPoll();
		} catch {
			setOptimisticAudioGeneratingIds((current) => {
				const next = new Set(current);
				next.delete(scene.id);
				return next;
			});
			toast.error("Impossible de generer cette voix.");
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

		const targetIds = new Set(scenesWithoutAudio.map((scene) => scene.id));
		setIsGeneratingAllAudio(true);
		setGlobalAudioTargetIds(targetIds);
		setOptimisticAudioGeneratingIds(
			(current) => new Set([...current, ...targetIds]),
		);

		try {
			await apiClient.patch(`/videos/${id}/scenes`, { scenes: pendingScenes });
			await apiClient.post(`/videos/${id}/generate-audio`, {
				sceneIds: scenesWithoutAudio.map((scene) => scene.id),
			});
			triggerPoll();
		} catch {
			setIsGeneratingAllAudio(false);
			setGlobalAudioTargetIds(null);
			setOptimisticAudioGeneratingIds((current) => {
				const next = new Set(current);
				for (const scene of scenesWithoutAudio) next.delete(scene.id);
				return next;
			});
			toast.error("Impossible de generer les voix manquantes.");
		} finally {
			// L'etat global reste actif jusqu'au retour du polling sur les scenes ciblees.
		}
	}

	async function handleRebuildVideo(values: VideoSetupValues) {
		const result = await decomposeScenes({
			prompt: values.prompt,
			template: values.template,
			targetDurationSeconds: values.targetDurationSeconds,
			language: values.language,
			character: values.character,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});
		if (!result) return;

		await apiClient.post(`/videos/${id}/rebuild`, {
			prompt: values.prompt,
			template: values.template,
			language: values.language,
			character: values.character,
			targetDurationSeconds: values.targetDurationSeconds,
			scenes: result,
			tone: values.tone,
			visualStyle: values.visualStyle,
			audioMode: values.audioMode,
			subtitleEnabled: values.subtitleEnabled,
			ambienceTrackId: values.ambienceTrackId,
		});

		setPendingScenes(result);
		setImagePrompts(result.map((scene) => scene.imagePrompt));
		setVideoPrompts(result.map((scene) => scene.videoPrompt));
		persistedLastVisitedStepRef.current = 1;
		setLastVisitedStep(1);
		setDisplayStep(1);
		triggerPoll();
	}

	async function handleGenerateMissingImages() {
		if (!video) return;

		const missingScenes = video.scenes
			.map((scene, index) => ({ scene, index }))
			.filter(({ scene }) => !scene.imageUrl);

		if (missingScenes.length === 0) return;

		setIsGeneratingMissingImages(true);
		imageBatchCancelRequestedRef.current = false;
		setOptimisticImageGeneratingIndexes(
			new Set(missingScenes.map(({ index }) => index)),
		);

		try {
			let startedPolling = false;
			for (const { index } of missingScenes) {
				if (imageBatchCancelRequestedRef.current) break;
				await apiClient.post(`/videos/${id}/scenes/${index}/regenerate-image`, {
					imagePrompt: imagePrompts[index],
				});
				if (!startedPolling) {
					triggerPoll();
					startedPolling = true;
				}
			}
		} catch {
			toast.error("Impossible de generer toutes les images manquantes.");
		} finally {
			const wasCancelled = imageBatchCancelRequestedRef.current;
			imageBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingImages(false);
			if (wasCancelled) {
				setOptimisticImageGeneratingIndexes(new Set());
				toast.success("Generation des images annulee apres la scene en cours.");
			}
		}
	}

	async function handleGenerateMissingVideos() {
		if (!video) return;

		const missingScenes = video.scenes
			.map((scene, index) => ({ scene, index }))
			.filter(({ scene }) => scene.imageUrl && !scene.videoUrl);

		if (missingScenes.length === 0) return;

		setIsGeneratingMissingVideos(true);
		videoBatchCancelRequestedRef.current = false;
		setOptimisticVideoGeneratingIndexes(
			new Set(missingScenes.map(({ index }) => index)),
		);

		try {
			let startedPolling = false;
			for (const { index } of missingScenes) {
				if (videoBatchCancelRequestedRef.current) break;
				await apiClient.post(`/videos/${id}/scenes/${index}/regenerate-video`, {
					videoPrompt: videoPrompts[index],
				});
				if (!startedPolling) {
					triggerPoll();
					startedPolling = true;
				}
			}
		} catch {
			toast.error("Impossible de generer toutes les videos manquantes.");
		} finally {
			const wasCancelled = videoBatchCancelRequestedRef.current;
			videoBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingVideos(false);
			if (wasCancelled) {
				setOptimisticVideoGeneratingIndexes(new Set());
				toast.success("Generation des videos annulee apres la scene en cours.");
			}
		}
	}

	async function handleCancelQueuedGeneration() {
		setIsCancellingGeneration(true);
		try {
			await apiClient.post(`/videos/${id}/cancel-generation`, {});
			toast.success("Annulation demandee. On stoppe la generation proprement.");
			triggerPoll();
		} catch {
			toast.error("Impossible d'annuler la generation.");
		} finally {
			setIsCancellingGeneration(false);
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

	function handleRegenerationStart() {
		setRegeneratingCount((current) => current + 1);
	}

	async function handleRegenerationEnd() {
		setRegeneratingCount((current) => Math.max(0, current - 1));
		triggerPoll();
	}

	function handleBack() {
		if (displayStep === 1) {
			handleRetry();
			return;
		}

		setDisplayStep((currentStep) => Math.max(1, currentStep - 1) as VideoStep);
	}

	const editableScenes = video
		? (pendingScenes ?? video.scenes.map(toDecomposedScene))
		: [];
	const hasNarration = video ? video.audioMode !== "none" : true;
	const audioGeneratingIds = new Set(
		video?.scenes
			.filter((scene) => scene.status === "generating_audio")
			.map((scene) => scene.id) ?? [],
	);
	for (const sceneId of optimisticAudioGeneratingIds) {
		audioGeneratingIds.add(sceneId);
	}
	const allPendingAudioReady =
		!hasNarration ||
		(editableScenes.length > 0 &&
			editableScenes.every((scene) => !!scene.audioUrl));
	const unlockedStep = video ? getUnlockedStep(video, allPendingAudioReady) : 1;

	useEffect(() => {
		if (displayStep === 0) return;
		setLastVisitedStep(
			(current) => Math.max(current, displayStep) as Exclude<VideoStep, 0>,
		);
	}, [displayStep]);

	useEffect(() => {
		if (!video || hydratedStepVideoIdRef.current === video.id) return;
		hydratedStepVideoIdRef.current = video.id;
		persistedLastVisitedStepRef.current = video.lastVisitedStep;
		skipNextStepPersistRef.current = true;
		setDisplayStep(
			Math.min(video.lastVisitedStep, unlockedStep) as Exclude<VideoStep, 0>,
		);
	}, [unlockedStep, video]);

	useEffect(() => {
		setDisplayStep((currentStep) => {
			if (currentStep === 0) return currentStep;
			if (currentStep === 4 && isStartingAssembly) return currentStep;
			return Math.min(currentStep, unlockedStep) as VideoStep;
		});
	}, [isStartingAssembly, unlockedStep]);

	useEffect(() => {
		if (!video || hydratedStepVideoIdRef.current !== video.id) {
			return;
		}

		if (skipNextStepPersistRef.current) {
			skipNextStepPersistRef.current = false;
			return;
		}

		if (lastVisitedStep === persistedLastVisitedStepRef.current) return;

		const nextLastVisitedStep = lastVisitedStep;
		persistedLastVisitedStepRef.current = nextLastVisitedStep;

		void apiClient
			.patch(`/videos/${video.id}/last-visited-step`, {
				lastVisitedStep: nextLastVisitedStep,
			})
			.catch(() => {
				persistedLastVisitedStepRef.current = video.lastVisitedStep;
			});
	}, [lastVisitedStep, video]);

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center gap-3 py-20">
				<XCircle className="h-10 w-10 text-destructive" />
				<Typography variant="h3">Impossible de charger la video</Typography>
				<Typography color="muted">{error}</Typography>
			</div>
		);
	}

	if (!video) {
		return (
			<div className="mx-auto mt-6 flex max-w-2xl flex-col gap-4">
				{["one", "two", "three", "four"].map((placeholderId) => (
					<ScenePlaceholder key={placeholderId} />
				))}
			</div>
		);
	}

	const allScenesErrored =
		video.scenes.length > 0 &&
		video.scenes.every((scene) => scene.status === "error");
	const missingPendingAudioCount = editableScenes.filter(
		(scene) => !scene.audioUrl,
	).length;
	const effectiveMissingPendingAudioCount = hasNarration
		? missingPendingAudioCount
		: 0;
	const allImagesReady =
		video.scenes.length > 0 &&
		video.scenes.every((scene) => scene.imageUrl || scene.status === "error");
	const audioReady = hasNarration
		? video.scenes.filter((scene) => scene.audioUrl).length
		: video.scenes.length;
	const imagesReady = video.scenes.filter((scene) => scene.imageUrl).length;
	const videosReady = video.scenes.filter(
		(scene) => scene.status === "done",
	).length;
	const missingImagesCount = video.scenes.filter(
		(scene) => !scene.imageUrl,
	).length;
	const missingVideosCount = video.scenes.filter(
		(scene) => scene.imageUrl && !scene.videoUrl,
	).length;
	const total = video.scenes.length || 1;
	const scenesToRender =
		video.scenes.length > 0
			? video.scenes
			: Array.from({ length: 4 }, (_, index) => ({
					id: `placeholder_${index}`,
					order: index + 1,
					narration: "",
					imagePrompt: "",
					videoPrompt: "",
					duration: 5 as const,
					audioUrl: null,
					audioDurationSeconds: null,
					narrationFitStatus: null,
					narrationFitAttempts: null,
					imageUrl: null,
					videoUrl: null,
					status: "pending" as const,
					errorMessage: null,
				}));
	const isAssemblyStageBusy =
		isStartingAssembly || video.status === "assembling";
	const stepMeta = getStepMeta(displayStep, video.status, hasNarration, {
		audioReady,
		imagesReady,
		total,
		videosReady,
	});
	const isReviewMode = displayStep < unlockedStep;
	const isPromptReviewMode = displayStep === 0 && lastVisitedStep >= 1;
	const isImagesStepReadOnly =
		isReviewMode &&
		(video.status === "generating_videos" ||
			video.status === "videos_ready" ||
			video.status === "assembling" ||
			video.status === "done" ||
			video.scenes.some(
				(scene) => scene.status === "generating_video" || !!scene.videoUrl,
			));
	const isVideosStepReadOnly =
		isReviewMode &&
		(video.status === "assembling" ||
			video.status === "done" ||
			Boolean(video.finalVideoUrl));

	function handleImagePromptChange(index: number, value: string) {
		setImagePrompts((current) =>
			current.map((prompt, promptIndex) =>
				promptIndex === index ? value : prompt,
			),
		);
	}

	function handleVideoPromptChange(index: number, value: string) {
		setVideoPrompts((current) =>
			current.map((prompt, promptIndex) =>
				promptIndex === index ? value : prompt,
			),
		);
	}

	let body = null;
	const isCancellationPending =
		video.errorMessage === VIDEO_GENERATION_CANCEL_REQUESTED;
	const videoStatusMessage = isCancellationPending
		? "Annulation en cours. On termine proprement ce qui est deja parti."
		: video.errorMessage;
	const hasQueuedAudioGeneration =
		video.status === "generating_audio" || audioGeneratingIds.size > 0;
	const hasQueuedImageGeneration =
		video.status === "generating_images" ||
		video.scenes.some((scene) => scene.status === "generating_image");
	const hasQueuedVideoGeneration =
		video.status === "generating_videos" ||
		video.scenes.some((scene) => scene.status === "generating_video");
	const isImageGenerationBusy =
		isGeneratingMissingImages ||
		hasQueuedImageGeneration ||
		isCancellingGeneration;
	const isVideoGenerationBusy =
		isGeneratingMissingVideos ||
		hasQueuedVideoGeneration ||
		isCancellingGeneration;

	switch (displayStep) {
		case 0:
			body = (
				<VideoSetupForm
					initialValues={{
						prompt: video.prompt,
						template: video.template,
						targetDurationSeconds: inferTargetDurationSeconds(video),
						language: video.language || "fr",
						character: video.character || "none",
						tone: video.tone || "humor",
						visualStyle: normalizeVideoVisualStyle(video.visualStyle),
						audioMode: video.audioMode || "narration",
						subtitleEnabled: video.subtitleEnabled ?? false,
						ambienceTrackId: video.ambienceTrackId ?? null,
					}}
					title="Modifie ton brief"
					subtitle={
						isPromptReviewMode
							? "Voici le brief de depart de ce projet. Tu consultes le prompt initial sans changer l'etape en cours."
							: "Regenere les scenes sur ce meme projet, sans creer une nouvelle video."
					}
					submitLabel="Regenerer les scenes"
					submitLoadingLabel="Generation des scenes..."
					isLoading={isDecomposing}
					isReadOnly={isPromptReviewMode}
					stepperActiveIndex={isPromptReviewMode ? unlockedStep : 0}
					secondaryAction={
						isPromptReviewMode ? (
							<Button onClick={() => setDisplayStep(unlockedStep)}>
								Revenir a l'etape en cours
							</Button>
						) : undefined
					}
					onSubmit={handleRebuildVideo}
				/>
			);
			break;
		case 1:
			body = (
				<VoicesStep
					scenes={editableScenes}
					hasNarration={hasNarration}
					generatingIds={audioGeneratingIds}
					isEditable={video.status === "pending"}
					isReviewMode={false}
					isGeneratingAllAudio={isGeneratingAllAudio}
					isCancellingGeneration={isCancellingGeneration}
					missingAudioCount={effectiveMissingPendingAudioCount}
					allAudioReady={allPendingAudioReady}
					onBack={handleBack}
					onContinue={() => setDisplayStep(2)}
					onCancelGeneration={
						!isReviewMode && hasQueuedAudioGeneration
							? handleCancelQueuedGeneration
							: undefined
					}
					onGenerateAllAudio={handleGenerateAllAudio}
					onResumeCurrentStep={() => setDisplayStep(unlockedStep)}
					onChangeScene={updatePendingScene}
					onGenerateAudio={handleGenerateAudio}
				/>
			);
			break;
		case 2:
			body = (
				<ImagesStep
					scenes={scenesToRender}
					imagePrompts={imagePrompts}
					videoId={id}
					optimisticGeneratingIndexes={optimisticImageGeneratingIndexes}
					allScenesErrored={allScenesErrored}
					allImagesReady={allImagesReady}
					missingImagesCount={missingImagesCount}
					isGeneratingMissingImages={isGeneratingMissingImages}
					isGenerationBusy={isImageGenerationBusy}
					isCancellingGeneration={isCancellingGeneration}
					isReviewMode={isImagesStepReadOnly}
					regeneratingCount={regeneratingCount}
					onBack={handleBack}
					onContinue={() => setDisplayStep(3)}
					onCancelGeneration={
						!isImagesStepReadOnly && isGeneratingMissingImages
							? () => {
									imageBatchCancelRequestedRef.current = true;
								}
							: !isImagesStepReadOnly && hasQueuedImageGeneration
								? handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingImages={handleGenerateMissingImages}
					onResumeCurrentStep={() => setDisplayStep(unlockedStep)}
					onImagePromptChange={handleImagePromptChange}
					onRegenerationStart={handleRegenerationStart}
					onRegenerationEnd={handleRegenerationEnd}
					onPreview={openPreview}
				/>
			);
			break;
		case 3:
			body = (
				<VideosStep
					scenes={scenesToRender}
					videoPrompts={videoPrompts}
					videoId={id}
					optimisticGeneratingIndexes={optimisticVideoGeneratingIndexes}
					isReady={video.status === "videos_ready"}
					missingVideosCount={missingVideosCount}
					isGeneratingMissingVideos={isGeneratingMissingVideos}
					isGenerationBusy={isVideoGenerationBusy}
					isCancellingGeneration={isCancellingGeneration}
					isReviewMode={isVideosStepReadOnly}
					onBack={handleBack}
					onContinue={async () => {
						setDisplayStep(4);
						await handleAssemble();
					}}
					onCancelGeneration={
						!isVideosStepReadOnly && isGeneratingMissingVideos
							? () => {
									videoBatchCancelRequestedRef.current = true;
								}
							: !isVideosStepReadOnly && hasQueuedVideoGeneration
								? handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingVideos={handleGenerateMissingVideos}
					onResumeCurrentStep={() => setDisplayStep(unlockedStep)}
					onVideoPromptChange={handleVideoPromptChange}
					onRegenerationStart={handleRegenerationStart}
					onRegenerationEnd={handleRegenerationEnd}
					onPreview={openPreview}
				/>
			);
			break;
		case 4:
			body = (
				<AssemblyStep
					isBusy={isAssemblyStageBusy}
					hasFinalVideo={Boolean(video.finalVideoUrl)}
					onBack={handleBack}
					onOpenFinalVideo={() => setDisplayStep(5)}
				/>
			);
			break;
		case 5:
			body = (
				<FinalVideoStep
					video={video}
					videoId={id}
					isRetryingAssembly={isRetryingAssembly}
					onBack={handleBack}
					onNewVideo={() => router.push("/videos/new")}
					onRetryAssembly={handleRetryAssembly}
					onRegenerationStart={handleRegenerationStart}
					onRegenerationEnd={handleRegenerationEnd}
					onPreview={openPreview}
				/>
			);
			break;
	}

	return (
		<div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
			{displayStep === 0 ? null : (
				<VideoStepHeader
					activeIndex={stepMeta.activeIndex}
					title={stepMeta.title}
					subtitle={stepMeta.subtitle}
				/>
			)}

			{!allScenesErrored && videoStatusMessage ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
					<Typography variant="sm" className="text-destructive">
						{videoStatusMessage}
					</Typography>
				</div>
			) : null}

			{body}
			<MediaPreviewModal preview={preview} onClose={() => setPreview(null)} />
		</div>
	);
}
