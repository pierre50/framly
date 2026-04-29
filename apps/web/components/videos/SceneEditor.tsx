"use client";

import type { DecomposedScene } from "@framly/shared";
import {
	getNarrationDurationValidation,
	getVideoUiCopy,
	type ProjectLanguage,
} from "@framly/shared";
import { FileText, Loader2, Mic, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { AudioWaveform } from "./AudioWaveform";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneDownloadAction } from "./SceneDownloadAction";
import { SceneItemHeader } from "./SceneItemHeader";
import { SceneStaleTag } from "./SceneStaleTag";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";
import {
	getAudioSceneStatus,
	getVideoToneFromSceneStatus,
} from "./videoStyles";

interface SceneEditorProps {
	scene: DecomposedScene;
	index: number;
	sceneCount: number;
	projectId: string;
	isGeneratingAudio: boolean;
	readOnly?: boolean;
	showAudioControls?: boolean;
	disableAudioGeneration?: boolean;
	emptyStateLabel?: string;
	textPlaceholder?: string;
	helperText?: string;
	narrationLanguage?: ProjectLanguage;
	onChange: (updated: DecomposedScene) => void;
	onBlur?: () => void;
	onMoveScene?: (index: number, direction: "up" | "down") => void;
	onGenerateAudio: () => void;
}

export function SceneEditor({
	scene,
	index,
	sceneCount,
	projectId,
	isGeneratingAudio,
	readOnly = false,
	showAudioControls = true,
	disableAudioGeneration = false,
	emptyStateLabel,
	textPlaceholder,
	helperText,
	narrationLanguage = "fr",
	onChange,
	onBlur,
	onMoveScene,
	onGenerateAudio,
}: SceneEditorProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const hasAudio = !!scene.audioUrl;
	const hasPlayableAudio = !!scene.audioUrl && !scene.audioStale;
	const audioRef = useRef<HTMLAudioElement | null>(null);
	// Snapshot de la dernière version avec audio — permet d'annuler une édition
	const savedScene = useRef<DecomposedScene | null>(hasAudio ? scene : null);
	const [isPlaying, setIsPlaying] = useState(false);
	if (hasAudio) savedScene.current = scene;
	const isInteractionLocked =
		readOnly || isGeneratingAudio || disableAudioGeneration;
	const effectiveStatus = getAudioSceneStatus(scene, isGeneratingAudio);
	const isAudioPreviewDisabled = isGeneratingAudio;
	const resolvedEmptyStateLabel =
		emptyStateLabel ?? copy.sceneEditor.scriptValidation;
	const resolvedTextPlaceholder =
		textPlaceholder ?? copy.sceneEditor.narrationPlaceholder;
	const narrationValidation = getNarrationDurationValidation({
		narration: scene.narration,
		duration: scene.duration,
		language: narrationLanguage,
	});

	useEffect(() => {
		if (!isAudioPreviewDisabled || !audioRef.current) return;
		audioRef.current.pause();
		audioRef.current.currentTime = 0;
		setIsPlaying(false);
	}, [isAudioPreviewDisabled]);

	function handleNarrationChange(narration: string) {
		if (isInteractionLocked) return;
		setIsPlaying(false);
		onChange({
			...scene,
			narration,
			audioUrl: null,
			audioDurationSeconds: null,
			narrationFitStatus: null,
			narrationFitAttempts: null,
		});
	}

	function handleCancel() {
		if (savedScene.current) onChange(savedScene.current);
	}

	function toggleAudioPreview() {
		if (!audioRef.current || !hasPlayableAudio || isAudioPreviewDisabled)
			return;

		if (isPlaying) {
			audioRef.current.pause();
			audioRef.current.currentTime = 0;
			setIsPlaying(false);
			return;
		}

		audioRef.current
			.play()
			.then(() => setIsPlaying(true))
			.catch(() => setIsPlaying(false));
	}

	return (
		<SceneCardFrame
			tone={getVideoToneFromSceneStatus(effectiveStatus)}
			thumbnail={
				<SceneThumbnailPanel>
					{showAudioControls && hasPlayableAudio ? (
						<>
							{/* biome-ignore lint/a11y/useMediaCaption: narration text is shown next to the player */}
							<audio
								ref={audioRef}
								key={scene.audioUrl}
								src={scene.audioUrl ?? ""}
								onEnded={() => setIsPlaying(false)}
								onPause={() => setIsPlaying(false)}
								className="hidden"
							/>
							<button
								type="button"
								onClick={toggleAudioPreview}
								disabled={isAudioPreviewDisabled}
								className="flex h-11 w-11 items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
								title={
									isPlaying
										? copy.sceneEditor.stopListening
										: copy.sceneEditor.listenVoice
								}
							>
								{isPlaying ? (
									<Pause className="h-5 w-5" />
								) : (
									<Play className="h-5 w-5 translate-x-px" />
								)}
							</button>
							<AudioWaveform />
							{isGeneratingAudio ? (
								<div className="absolute inset-0 flex items-center justify-center bg-background/45 backdrop-blur-[1px]">
									<Loader2 className="h-5 w-5 animate-spin text-foreground" />
								</div>
							) : null}
						</>
					) : showAudioControls ? (
						isGeneratingAudio ? (
							<div className="flex h-full w-full items-center justify-center text-muted-foreground">
								<Loader2 className="h-5 w-5 animate-spin" />
							</div>
						) : (
							<button
								type="button"
								onClick={onGenerateAudio}
								disabled={isInteractionLocked || narrationValidation.isTooLong}
								className="flex h-full w-full flex-col items-center justify-center gap-2 bg-transparent px-2 text-muted-foreground transition-colors hover:bg-background/20 disabled:cursor-not-allowed"
							>
								<Mic className="h-5 w-5" />
								<Typography
									variant="xs"
									color="muted"
									className="leading-tight"
								>
									{copy.sceneEditor.generateVoice}
								</Typography>
							</button>
						)
					) : (
						<div className="flex h-full w-full flex-col items-center justify-center gap-2 px-2 text-center text-muted-foreground">
							<FileText className="h-5 w-5" />
							<Typography variant="xs" color="muted" className="leading-tight">
								{resolvedEmptyStateLabel}
							</Typography>
						</div>
					)}
				</SceneThumbnailPanel>
			}
			header={
				<SceneItemHeader
					index={index}
					status={effectiveStatus}
					duration={scene.duration}
					canMoveUp={index > 0}
					canMoveDown={index < sceneCount - 1}
					moveDisabled={isInteractionLocked}
					onMoveUp={
						onMoveScene ? () => onMoveScene(index, "up") : undefined
					}
					onMoveDown={
						onMoveScene ? () => onMoveScene(index, "down") : undefined
					}
				/>
			}
			footer={
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						{hasAudio ? (
							<SceneDownloadAction
								projectId={projectId}
								sceneIndex={index}
								asset="audio"
								fileName={`scene-${index + 1}-audio`}
								label={copy.sceneEditor.downloadAudio}
							/>
						) : null}
					</div>
					<div className="flex justify-end gap-3">
						{savedScene.current && !hasAudio && !readOnly ? (
							<Button
								variant="ghost"
								size="sm"
								onClick={handleCancel}
								disabled={isInteractionLocked}
								leftIcon={X}
								className="shrink-0"
							>
								{copy.sceneEditor.cancel}
							</Button>
						) : null}
					</div>
				</div>
			}
		>
			<Textarea
				value={scene.narration}
				onChange={(e) => handleNarrationChange(e.target.value)}
				onBlur={onBlur}
				disabled={isInteractionLocked}
				className="min-h-20 resize-none text-sm"
				placeholder={resolvedTextPlaceholder}
			/>
			<Typography
				variant="xs"
				className={
					narrationValidation.isTooLong
						? "mt-3 text-destructive"
						: "mt-3 text-muted-foreground"
				}
			>
				{narrationValidation.isTooLong
					? copy.sceneEditor.narrationTooLong(
							narrationValidation.characterCount,
							narrationValidation.maxCharacterCount,
						)
					: `${copy.sceneEditor.narrationLimitHint(
							narrationValidation.maxCharacterCount,
							scene.duration,
						)} ${copy.sceneEditor.narrationCharactersRemaining(
							narrationValidation.remainingCharacters,
							narrationValidation.maxCharacterCount,
						)}`}
			</Typography>
			{scene.errorMessage ? (
				<Typography variant="xs" className="mt-3 text-destructive">
					{scene.errorMessage}
				</Typography>
			) : null}
			{showAudioControls && hasAudio && scene.audioStale ? (
				<div className="mt-3">
					<SceneStaleTag label={copy.sceneEditor.voiceNeedsRefresh} />
				</div>
			) : null}
			{helperText ? (
				<Typography variant="xs" color="muted" className="mt-3">
					{helperText}
				</Typography>
			) : hasPlayableAudio ? (
				<Typography variant="xs" color="muted" className="mt-3">
					{copy.sceneEditor.generatedVoiceHint}
				</Typography>
			) : null}
		</SceneCardFrame>
	);
}
