"use client";

import { getVideoUiCopy } from "@framly/shared";
import type { DecomposedScene } from "@framly/shared";
import { SCENE_DURATION_OPTIONS } from "@framly/shared";
import { FileText, Loader2, Mic, Pause, Play, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { AudioWaveform } from "./AudioWaveform";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneItemHeader } from "./SceneItemHeader";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";

interface SceneEditorProps {
	scene: DecomposedScene;
	index: number;
	isGeneratingAudio: boolean;
	readOnly?: boolean;
	showAudioControls?: boolean;
	disableAudioGeneration?: boolean;
	emptyStateLabel?: string;
	textPlaceholder?: string;
	helperText?: string;
	onChange: (updated: DecomposedScene) => void;
	onGenerateAudio: () => void;
}

export function SceneEditor({
	scene,
	index,
	isGeneratingAudio,
	readOnly = false,
	showAudioControls = true,
	disableAudioGeneration = false,
	emptyStateLabel,
	textPlaceholder,
	helperText,
	onChange,
	onGenerateAudio,
}: SceneEditorProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const hasAudio = !!scene.audioUrl;
	const audioRef = useRef<HTMLAudioElement | null>(null);
	// Snapshot de la dernière version avec audio — permet d'annuler une édition
	const savedScene = useRef<DecomposedScene | null>(hasAudio ? scene : null);
	const [isPlaying, setIsPlaying] = useState(false);
	if (hasAudio) savedScene.current = scene;
	const resolvedEmptyStateLabel =
		emptyStateLabel ?? copy.sceneEditor.scriptValidation;
	const resolvedTextPlaceholder =
		textPlaceholder ?? copy.sceneEditor.narrationPlaceholder;

	function handleNarrationChange(narration: string) {
		if (readOnly) return;
		setIsPlaying(false);
		onChange({ ...scene, narration, audioUrl: null });
	}

	function handleCancel() {
		if (savedScene.current) onChange(savedScene.current);
	}

	function toggleAudioPreview() {
		if (!audioRef.current || !hasAudio) return;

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
			tone={
				showAudioControls && isGeneratingAudio
					? "active"
					: showAudioControls && hasAudio
						? "success"
						: "default"
			}
			thumbnail={
				<SceneThumbnailPanel>
					{showAudioControls && hasAudio ? (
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
								className="flex h-11 w-11 items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm transition-transform hover:scale-105"
								title={
									isPlaying
										? copy.sceneEditor.stopListening
										: copy.sceneEditor.listenVoice
								}
							>
								{isPlaying ? (
									<Pause className="h-5 w-5" />
								) : (
									<Play className="h-5 w-5 translate-x-[1px]" />
								)}
							</button>
							<AudioWaveform />
						</>
					) : showAudioControls ? (
						<button
							type="button"
							onClick={onGenerateAudio}
							disabled={isGeneratingAudio || readOnly || disableAudioGeneration}
							className="flex h-full w-full flex-col items-center justify-center gap-2 bg-transparent px-2 text-muted-foreground transition-colors hover:bg-background/20 disabled:cursor-not-allowed"
						>
							{isGeneratingAudio ? (
								<Loader2 className="h-5 w-5 animate-spin text-primary" />
							) : (
								<Mic className="h-5 w-5" />
							)}
							<Typography variant="xs" color="muted" className="leading-tight">
								{isGeneratingAudio
									? copy.sceneEditor.generating
									: copy.sceneEditor.generateVoice}
							</Typography>
						</button>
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
					status={
						isGeneratingAudio ? "generating_audio" : hasAudio ? "done" : "pending"
					}
				/>
			}
			footer={
				<div className="flex items-center justify-between gap-3">
					<div className="flex gap-1">
						{SCENE_DURATION_OPTIONS.map((d) => (
							<ToggleButton
								key={d}
								selected={scene.duration === d}
								disabled={readOnly}
								onClick={() => onChange({ ...scene, duration: d })}
								className="h-7 w-10 rounded text-xs"
							>
								{d}s
							</ToggleButton>
						))}
					</div>
					{savedScene.current && !hasAudio && !readOnly && (
						<Button
							variant="ghost"
							size="sm"
							onClick={handleCancel}
							disabled={isGeneratingAudio}
							leftIcon={X}
							className="shrink-0"
						>
							{copy.sceneEditor.cancel}
						</Button>
					)}
				</div>
			}
		>
			<Textarea
				value={scene.narration}
				onChange={(e) => handleNarrationChange(e.target.value)}
				disabled={readOnly}
				className="min-h-20 resize-none text-sm"
				placeholder={resolvedTextPlaceholder}
			/>
			{helperText ? (
				<Typography variant="xs" color="muted" className="mt-3">
					{helperText}
				</Typography>
			) : hasAudio ? (
				<Typography variant="xs" color="muted" className="mt-3">
					{copy.sceneEditor.generatedVoiceHint}
				</Typography>
			) : null}
		</SceneCardFrame>
	);
}
