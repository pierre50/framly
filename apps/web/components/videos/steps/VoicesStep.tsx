"use client";

import type { DecomposedScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface VoicesStepProps {
	scenes: DecomposedScene[];
	hasNarration: boolean;
	generatingIds: Set<string>;
	isEditable: boolean;
	isReviewMode: boolean;
	isGeneratingAllAudio: boolean;
	isCancellingGeneration?: boolean;
	missingNarrationCount: number;
	missingAudioCount: number;
	isStepReady: boolean;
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
	missingNarrationCount,
	missingAudioCount,
	isStepReady,
	onBack,
	onContinue,
	onCancelGeneration,
	onGenerateAllAudio,
	onResumeCurrentStep,
	onChangeScene,
	onGenerateAudio,
}: VoicesStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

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
							hasNarration
								? copy.sceneEditor.scriptValidation
								: copy.sceneEditor.sceneReview
						}
						textPlaceholder={
							hasNarration
								? copy.sceneEditor.narrationPlaceholder
								: copy.sceneEditor.sceneDescriptionPlaceholder
						}
						helperText={
							hasNarration ? undefined : copy.sceneEditor.noVoiceHelper
						}
						onChange={(updated) => onChangeScene(index, updated)}
						onGenerateAudio={() => onGenerateAudio(index)}
					/>
				))}
			</div>

			{!hasNarration ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{missingNarrationCount > 0
							? copy.voicesStep.noNarrationPendingNotice(
									missingNarrationCount,
								)
							: copy.voicesStep.noNarrationNotice}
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
								{copy.voicesStep.generateMissing(missingAudioCount)}
							</Button>
						) : undefined
					}
				>
					<Typography variant="sm" color="muted">
						{copy.voicesStep.waitingNotice}
					</Typography>
				</VideoPhaseNotice>
			) : (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.voicesStep.readyNotice}
					</Typography>
				</VideoPhaseNotice>
			)}

			<VideoStepFooter
				isFirstStep={true}
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
							{copy.voicesStep.resumeCurrentStep}
						</Button>
					) : onCancelGeneration ? (
						<Button
							variant="destructiveGlass"
							onClick={onCancelGeneration}
							loading={isCancellingGeneration}
						>
							{copy.voicesStep.cancel}
						</Button>
					) : undefined
				}
				continueLabel={isReviewMode ? undefined : copy.voicesStep.continue}
				continueDisabled={
					isReviewMode ? undefined : !isStepReady || isGeneratingAllAudio
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
