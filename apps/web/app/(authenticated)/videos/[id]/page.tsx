"use client";

import {
	type DecomposedScene,
	getDefaultToneForVisualStyle,
	getVideoUiCopy,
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
import { ScriptStep } from "@/components/videos/steps/ScriptStep";
import {
	VideoSetupForm,
	type VideoSetupValues,
} from "@/components/videos/VideoSetupForm";
import { VideoStepHeader } from "@/components/videos/VideoStepHeader";
import { useLanguage } from "@/context/LanguageContext";
import { useVideoPolling } from "@/hooks/useVideoPolling";
import { apiClient } from "@/lib/api-client";

type VideoStep = 0 | 1 | 2 | 3 | 4 | 5;
type WizardViewMode = "active" | "review";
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
	hasNarration: boolean,
	isScenesStepReady: boolean,
): Exclude<VideoStep, 0> {
	if (video.status === "done") return 5;
	if (video.status === "assembling") return 4;
	if (
		video.status === "error" &&
		video.scenes.some((scene) => scene.status === "done" && !!scene.videoUrl)
	) {
		return 4;
	}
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

	if (!hasNarration) {
		const hasExplicitlyValidatedScenes = (video.lastVisitedStep ?? 1) >= 2;
		return isScenesStepReady && hasExplicitlyValidatedScenes ? 2 : 1;
	}

	return isScenesStepReady ? 2 : 1;
}

function getViewMode(
	viewedStep: VideoStep,
	lastVisitedStep: Exclude<VideoStep, 0>,
): WizardViewMode {
	return viewedStep < lastVisitedStep ? "review" : "active";
}

function getPreviousViewedStep(params: {
	currentStep: VideoStep;
	projectStep: Exclude<VideoStep, 0>;
	hasFinalVideo: boolean;
}): VideoStep {
	const { currentStep, projectStep, hasFinalVideo } = params;

	if (currentStep === 5 && projectStep === 5 && hasFinalVideo) {
		return 3;
	}

	if (currentStep === 4 && projectStep === 5 && hasFinalVideo) {
		return 3;
	}

	if (currentStep <= 1) {
		return 0;
	}

	return (currentStep - 1) as VideoStep;
}

function getStepMeta(
	step: VideoStep,
	status: VideoStatus,
	hasNarration: boolean,
	copy: ReturnType<typeof getVideoUiCopy>,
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
				title: hasNarration
					? copy.page.stepMeta.scenesAndVoices
					: copy.page.stepMeta.scenesOnly,
				subtitle: hasNarration
					? copy.page.stepMeta.scenesAndVoicesSubtitle
					: copy.page.stepMeta.scenesOnlySubtitle,
			};
		case 2:
			return {
				activeIndex: 2,
				title:
					counts.imagesReady >= counts.total || status === "images_ready"
						? copy.page.stepMeta.imagesReady
						: status === "generating_images"
							? copy.page.stepMeta.generatingImages
							: copy.page.stepMeta.preparingImages,
				subtitle: copy.page.stepMeta.imagesGenerated(
					counts.imagesReady,
					counts.total,
				),
			};
		case 3:
			return {
				activeIndex: 3,
				title:
					counts.videosReady >= counts.total || status === "videos_ready"
						? copy.page.stepMeta.videosReady
						: copy.page.stepMeta.generatingVideos,
				subtitle: copy.page.stepMeta.videosGenerated(
					counts.videosReady,
					counts.total,
				),
			};
		case 4:
			return {
				activeIndex: 4,
				title:
					status === "done"
						? copy.page.stepMeta.assemblyDone
						: status === "error"
							? copy.page.stepMeta.assemblyFailed
							: copy.page.stepMeta.assemblyInProgress,
				subtitle:
					status === "done"
						? copy.page.stepMeta.finalVideoAvailable
						: status === "error"
							? copy.page.stepMeta.assemblyFailedSubtitle
							: copy.page.stepMeta.assemblingScenes,
			};
		case 5:
			return {
				activeIndex: 5,
				title: copy.page.stepMeta.videoReady,
				subtitle: undefined,
			};
	}

	return {
		activeIndex: 1,
		title: copy.page.stepMeta.scenesAndVoices,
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
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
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
	const shouldAutoOpenFinalStepRef = useRef(false);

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

	const promptInitKeyRef = useRef<string | null>(null);
	useEffect(() => {
		if (!video) return;
		const key = `${video.id}_${video.scenes.length}`;
		if (promptInitKeyRef.current === key) return;
		promptInitKeyRef.current = key;
		setImagePrompts(video.scenes.map((scene) => scene.imagePrompt));
		setVideoPrompts(video.scenes.map((scene) => scene.videoPrompt));
	}, [video]);

	useEffect(() => {
		if (!video) return;
		if (video.status === "assembling") return;
		if (video.status === "error") {
			shouldAutoOpenFinalStepRef.current = false;
		}
		setIsStartingAssembly(false);
		setIsRetryingAssembly(false);
	}, [video]);

	useEffect(() => {
		if (
			displayStep === 4 &&
			shouldAutoOpenFinalStepRef.current &&
			video?.status === "done" &&
			video.finalVideoUrl
		) {
			shouldAutoOpenFinalStepRef.current = false;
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
			toast.error(copy.page.toasts.generateVoiceError);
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
			toast.error(copy.page.toasts.generateMissingVoicesError);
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
			toast.error(copy.page.toasts.generateMissingImagesError);
		} finally {
			const wasCancelled = imageBatchCancelRequestedRef.current;
			imageBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingImages(false);
			if (wasCancelled) {
				setOptimisticImageGeneratingIndexes(new Set());
				toast.success(copy.page.toasts.cancelImagesSuccess);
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
			toast.error(copy.page.toasts.generateMissingVideosError);
		} finally {
			const wasCancelled = videoBatchCancelRequestedRef.current;
			videoBatchCancelRequestedRef.current = false;
			setIsGeneratingMissingVideos(false);
			if (wasCancelled) {
				setOptimisticVideoGeneratingIndexes(new Set());
				toast.success(copy.page.toasts.cancelVideosSuccess);
			}
		}
	}

	async function handleCancelQueuedGeneration() {
		setIsCancellingGeneration(true);
		try {
			await apiClient.post(`/videos/${id}/cancel-generation`, {});
			toast.success(copy.page.toasts.cancelGenerationSuccess);
			triggerPoll();
		} catch {
			toast.error(copy.page.toasts.cancelGenerationError);
		} finally {
			setIsCancellingGeneration(false);
		}
	}

	async function handleAssemble() {
		shouldAutoOpenFinalStepRef.current = true;
		setIsStartingAssembly(true);
		try {
			await apiClient.post(`/videos/${id}/assemble`, {});
			triggerPoll();
		} catch {
			shouldAutoOpenFinalStepRef.current = false;
			toast.error(copy.page.toasts.startAssemblyError);
			setIsStartingAssembly(false);
		}
	}

	async function handleRetryAssembly() {
		shouldAutoOpenFinalStepRef.current = true;
		setIsRetryingAssembly(true);
		try {
			await apiClient.post(`/videos/${id}/retry-assembly`, {});
			triggerPoll();
		} catch {
			shouldAutoOpenFinalStepRef.current = false;
			toast.error(copy.page.toasts.retryAssemblyError);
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

	async function handleStep1Continue() {
		if (!hasNarration && pendingScenes) {
			try {
				await apiClient.patch(`/videos/${id}/scenes`, {
					scenes: pendingScenes,
				});
			} catch {
				toast.error(copy.page.toasts.saveScenesError);
				return;
			}
		}
		setDisplayStep(2);
	}

	function handleBack() {
		setDisplayStep((currentStep) => {
			return getPreviousViewedStep({
				currentStep,
				projectStep,
				hasFinalVideo: Boolean(video?.finalVideoUrl),
			});
		});
	}

	const editableScenes = video
		? (pendingScenes ?? video.scenes.map(toDecomposedScene))
		: [];
	const hasNarration = video ? video.audioMode !== "none" : true;
	const missingPendingNarrationCount = editableScenes.filter(
		(scene) => scene.narration.trim().length === 0,
	).length;
	const audioGeneratingIds = new Set(
		video?.scenes
			.filter((scene) => scene.status === "generating_audio")
			.map((scene) => scene.id) ?? [],
	);
	for (const sceneId of optimisticAudioGeneratingIds) {
		audioGeneratingIds.add(sceneId);
	}
	const isPendingScenesStepReady = hasNarration
		? editableScenes.length > 0 &&
			editableScenes.every((scene) => !!scene.audioUrl)
		: editableScenes.length > 0 && missingPendingNarrationCount === 0;
	const projectStep = video
		? getUnlockedStep(video, hasNarration, isPendingScenesStepReady)
		: 1;
	const viewMode = getViewMode(displayStep, lastVisitedStep);
	const isReviewMode = viewMode === "review";

	useEffect(() => {
		if (displayStep === 0 || isReviewMode) return;
		setLastVisitedStep(
			(current) => Math.max(current, displayStep) as Exclude<VideoStep, 0>,
		);
	}, [displayStep, isReviewMode]);

	useEffect(() => {
		if (!video || hydratedStepVideoIdRef.current === video.id) return;
		hydratedStepVideoIdRef.current = video.id;
		persistedLastVisitedStepRef.current = video.lastVisitedStep;
		skipNextStepPersistRef.current = true;
		setLastVisitedStep(video.lastVisitedStep);
		setDisplayStep(
			Math.min(video.lastVisitedStep, projectStep) as Exclude<VideoStep, 0>,
		);
	}, [projectStep, video]);

	useEffect(() => {
		setDisplayStep((currentStep) => {
			if (currentStep === 0) return currentStep;
			if (currentStep === 4 && isStartingAssembly) return currentStep;
			if (currentStep === 4 && video?.status === "error") return currentStep;
			return Math.min(currentStep, projectStep) as VideoStep;
		});
	}, [isStartingAssembly, projectStep, video?.status]);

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
				<Typography variant="h3">{copy.page.loadVideoError}</Typography>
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
	const localizedStepMeta = getStepMeta(
		displayStep,
		video.status,
		hasNarration,
		copy,
		{
			audioReady,
			imagesReady,
			total,
			videosReady,
		},
	);
	const currentStepMeta = getStepMeta(
		projectStep,
		video.status,
		hasNarration,
		copy,
		{
			audioReady,
			imagesReady,
			total,
			videosReady,
		},
	);
	const isPromptReviewMode = displayStep === 0 && lastVisitedStep >= 1;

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
		? copy.page.cancellationPending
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
	const showInlineAssemblyErrorCard =
		(displayStep === 4 && video.status === "error") ||
		(displayStep === 5 && video.status === "error" && !video.finalVideoUrl);
	const shouldShowTopErrorBanner =
		!isReviewMode &&
		!allScenesErrored &&
		Boolean(videoStatusMessage) &&
		!showInlineAssemblyErrorCard;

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
						visualStyle: normalizeVideoVisualStyle(video.visualStyle),
						tone: video.tone || getDefaultToneForVisualStyle(video.visualStyle),
						audioMode: video.audioMode || "narration",
						subtitleEnabled: video.subtitleEnabled ?? true,
						ambienceTrackId: video.ambienceTrackId ?? null,
					}}
					title={copy.page.editBriefTitle}
					subtitle={
						isPromptReviewMode
							? copy.page.editBriefReviewSubtitle
							: copy.page.editBriefRegenerateSubtitle
					}
					submitLabel={copy.page.regenerateScenes}
					submitLoadingLabel={copy.page.regeneratingScenes}
					isLoading={isDecomposing}
					isReadOnly={isPromptReviewMode}
					stepperActiveIndex={isPromptReviewMode ? projectStep : 0}
					secondaryAction={
						isPromptReviewMode ? (
							<Button onClick={() => setDisplayStep(projectStep)}>
								{copy.page.returnToCurrentStep}
							</Button>
						) : undefined
					}
					onSubmit={handleRebuildVideo}
				/>
			);
			break;
		case 1:
			body = (
				<ScriptStep
					scenes={editableScenes}
					hasNarration={hasNarration}
					generatingIds={audioGeneratingIds}
					isEditable={video.status === "pending"}
					isReviewMode={isReviewMode}
					isGeneratingAllAudio={isGeneratingAllAudio}
					isCancellingGeneration={isCancellingGeneration}
					missingNarrationCount={missingPendingNarrationCount}
					missingAudioCount={effectiveMissingPendingAudioCount}
					isStepReady={isPendingScenesStepReady}
					onBack={handleBack}
					onContinue={handleStep1Continue}
					onCancelGeneration={
						!isReviewMode && hasQueuedAudioGeneration
							? handleCancelQueuedGeneration
							: undefined
					}
					onGenerateAllAudio={handleGenerateAllAudio}
					onResumeCurrentStep={async () => {
						if (pendingScenes) {
							try {
								await apiClient.patch(`/videos/${id}/scenes`, { scenes: pendingScenes });
							} catch {
								toast.error(copy.page.toasts.saveScenesError);
							}
						}
						setDisplayStep(projectStep);
					}}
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
					isReviewMode={isReviewMode}
					regeneratingCount={regeneratingCount}
					onBack={handleBack}
					onContinue={() => setDisplayStep(3)}
					onCancelGeneration={
						!isReviewMode && isGeneratingMissingImages
							? () => {
									imageBatchCancelRequestedRef.current = true;
								}
							: !isReviewMode && hasQueuedImageGeneration
								? handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingImages={handleGenerateMissingImages}
					onResumeCurrentStep={() => setDisplayStep(projectStep)}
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
					isReviewMode={isReviewMode}
					onBack={handleBack}
					onContinue={async () => {
						setDisplayStep(4);
						await handleAssemble();
					}}
					onCancelGeneration={
						!isReviewMode && isGeneratingMissingVideos
							? () => {
									videoBatchCancelRequestedRef.current = true;
								}
							: !isReviewMode && hasQueuedVideoGeneration
								? handleCancelQueuedGeneration
								: undefined
					}
					onGenerateMissingVideos={handleGenerateMissingVideos}
					onResumeCurrentStep={() => setDisplayStep(projectStep)}
					onReassemble={
						isReviewMode &&
						Boolean(video.finalVideoUrl) &&
						video.status !== "done" &&
						video.status !== "assembling"
							? async () => {
									setDisplayStep(4);
									await handleAssemble();
								}
							: undefined
					}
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
					hasError={video.status === "error"}
					errorMessage={video.errorMessage}
					isBusy={isAssemblyStageBusy}
					hasFinalVideo={Boolean(video.finalVideoUrl)}
					isRetryingAssembly={isRetryingAssembly}
					isReviewMode={isReviewMode}
					onBack={handleBack}
					onOpenFinalVideo={() => setDisplayStep(5)}
					onResumeCurrentStep={() => setDisplayStep(projectStep)}
					onRetryAssembly={handleRetryAssembly}
				/>
			);
			break;
		case 5:
			body = (
				<FinalVideoStep
					video={video}
					isRetryingAssembly={isRetryingAssembly}
					onBack={handleBack}
					onNewVideo={() => router.push("/videos/new")}
					onRetryAssembly={handleRetryAssembly}
				/>
			);
			break;
	}

	return (
		<div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
			{displayStep === 0 ? null : (
				<VideoStepHeader
					activeIndex={
						isReviewMode
							? currentStepMeta.activeIndex
							: localizedStepMeta.activeIndex
					}
					title={localizedStepMeta.title}
					subtitle={localizedStepMeta.subtitle}
					reviewNotice={
						isReviewMode
							? copy.page.reviewModeNotice(currentStepMeta.title)
							: undefined
					}
				/>
			)}

			{shouldShowTopErrorBanner ? (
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
