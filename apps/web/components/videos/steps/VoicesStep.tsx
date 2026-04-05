"use client";

import type { DecomposedScene } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { VideoStepFooter } from "./VideoStepFooter";

interface VoicesStepProps {
	scenes: DecomposedScene[];
	hasNarration: boolean;
	generatingIds: Set<string>;
	isEditable: boolean;
	isReviewMode: boolean;
	isGeneratingAllAudio: boolean;
	isCancellingGeneration?: boolean;
	missingAudioCount: number;
	allAudioReady: boolean;
	onBack: () => void;
	onContinue: () => void;
	onCancelGeneration?: () => void;
	onGenerateAllAudio: () => void;
	onResumeCurrentStep: () => void;
	onChangeScene: (index: number, scene: DecomposedScene) => void;
	onGenerateAudio: (index: number) => void;
}

export function VoicesStep({
	scenes,
	hasNarration,
	generatingIds,
	isEditable,
	isReviewMode,
	isGeneratingAllAudio,
	isCancellingGeneration = false,
	missingAudioCount,
	allAudioReady,
	onBack,
	onContinue,
	onCancelGeneration,
	onGenerateAllAudio,
	onResumeCurrentStep,
	onChangeScene,
	onGenerateAudio,
}: VoicesStepProps) {
	return (
		<>
			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<SceneEditor
						key={scene.id}
						scene={scene}
						index={index}
						isGeneratingAudio={generatingIds.has(scene.id)}
						readOnly={!isEditable}
						disableAudioGeneration={isGeneratingAllAudio}
						showAudioControls={hasNarration}
						emptyStateLabel={
							hasNarration ? "Validation du script" : "Relecture de la scene"
						}
						textPlaceholder={
							hasNarration
								? "Texte de narration…"
								: "Description de la scene…"
						}
						helperText={
							hasNarration
								? undefined
								: "Cette scene n'aura pas de voix off. Tu peux ajuster le texte et la duree avant de lancer les images."
						}
						onChange={(updated) => onChangeScene(index, updated)}
						onGenerateAudio={() => onGenerateAudio(index)}
					/>
				))}
			</div>

			{!hasNarration ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						Ce projet est en mode sans narration. Verifie les scenes, puis
						passe directement aux images.
					</Typography>
				</VideoPhaseNotice>
			) : missingAudioCount > 0 ? (
				<VideoPhaseNotice
					action={
						isEditable ? (
								<Button
									variant="outline"
									onClick={onGenerateAllAudio}
									disabled={isGeneratingAllAudio}
									loading={isGeneratingAllAudio}
								>
								Generer les {missingAudioCount} voix manquantes
							</Button>
						) : undefined
					}
				>
					<Typography variant="sm" color="muted">
						La suite reste manuelle: on attend que toutes les voix soient
						pretes avant de lancer les images.
					</Typography>
				</VideoPhaseNotice>
			) : (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						Toutes les voix sont valides. Tu peux lancer les images quand tu
						veux.
					</Typography>
				</VideoPhaseNotice>
			)}

			<VideoStepFooter
				isFirstStep={false}
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
							Revenir a l'etape en cours
						</Button>
					) : onCancelGeneration ? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelGeneration}
							loading={isCancellingGeneration}
						>
							Annuler
						</Button>
					) : undefined
				}
				continueLabel="Valider et continuer"
				continueDisabled={!allAudioReady || isGeneratingAllAudio}
				onContinue={onContinue}
			/>
		</>
	);
}
