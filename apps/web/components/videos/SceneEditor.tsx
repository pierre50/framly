"use client";

import type { DecomposedScene } from "@framly/shared";
import { SCENE_DURATION_OPTIONS } from "@framly/shared";
import { CheckCircle2, Loader2, Mic, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";

interface SceneEditorProps {
	scene: DecomposedScene;
	index: number;
	isGeneratingAudio: boolean;
	onChange: (updated: DecomposedScene) => void;
	onGenerateAudio: () => void;
}

export function SceneEditor({
	scene,
	index,
	isGeneratingAudio,
	onChange,
	onGenerateAudio,
}: SceneEditorProps) {
	const hasAudio = !!scene.audioUrl;
	// Snapshot de la dernière version avec audio — permet d'annuler une édition
	const savedScene = useRef<DecomposedScene | null>(hasAudio ? scene : null);
	if (hasAudio) savedScene.current = scene;

	function handleNarrationChange(narration: string) {
		onChange({ ...scene, narration, audioUrl: null });
	}

	function handleCancel() {
		if (savedScene.current) onChange(savedScene.current);
	}

	return (
		<div className="flex flex-col gap-3 p-4 rounded-xl border border-border bg-card">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<Typography variant="sm" className="font-semibold text-foreground/80">
						Scène {index + 1}
					</Typography>
					{isGeneratingAudio ? (
						<span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600">
							<Loader2 className="h-3 w-3 animate-spin" />
							Voix en cours…
						</span>
					) : hasAudio ? (
						<span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
							<CheckCircle2 className="h-3 w-3" />
							Voix prête
						</span>
					) : null}
				</div>
				<div className="flex gap-1">
					{SCENE_DURATION_OPTIONS.map((d) => (
						<ToggleButton
							key={d}
							selected={scene.duration === d}
							onClick={() => onChange({ ...scene, duration: d })}
							className="w-10 h-7 text-xs rounded"
						>
							{d}s
						</ToggleButton>
					))}
				</div>
			</div>

			{/* Narration */}
			<Textarea
				value={scene.narration}
				onChange={(e) => handleNarrationChange(e.target.value)}
				className="min-h-16 resize-none text-sm"
				placeholder="Texte de narration…"
			/>

			{/* Audio */}
			<div className="flex items-center gap-3">
				{hasAudio ? (
					// biome-ignore lint/a11y/useMediaCaption: narration is visible above
					<audio
						key={scene.audioUrl}
						src={scene.audioUrl ?? ""}
						controls
						className="h-8 w-full rounded"
					/>
				) : (
					<div className="flex items-center gap-2 w-full">
						<Button
							variant="outline"
							size="sm"
							onClick={onGenerateAudio}
							disabled={isGeneratingAudio}
							leftIcon={isGeneratingAudio ? undefined : Mic}
							className="flex-1"
						>
							{isGeneratingAudio ? (
								<>
									<Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
									Génération de la voix…
								</>
							) : (
								"Générer la voix"
							)}
						</Button>
						{savedScene.current && (
							<Button
								variant="ghost"
								size="sm"
								onClick={handleCancel}
								disabled={isGeneratingAudio}
								leftIcon={X}
								className="shrink-0"
							>
								Annuler
							</Button>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
