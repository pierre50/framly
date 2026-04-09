"use client";

import type { DecomposedScene } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { VideoPhaseNotice } from "@/components/videos/VideoPhaseNotice";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface ScenesStepProps {
	scenes: DecomposedScene[];
	hasNarration: boolean;
	generatingIds: Set<string>;
	isEditable: boolean;
	isReviewMode: boolean;
	isGeneratingAllAudio: boolean;
	isGenerationBusy: boolean;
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
	onAddScene: () => void;
	onRemoveScene: (index: number) => void;
}

export function ScenesStep({
	scenes,
	hasNarration,
	generatingIds,
	isEditable,
	isReviewMode,
	isGeneratingAllAudio,
	isGenerationBusy,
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
	onAddScene,
	onRemoveScene,
}: ScenesStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const isSceneInteractionLocked = isGenerationBusy;
	const canRemoveScene =
		isEditable && scenes.length > 2 && !isSceneInteractionLocked;

	return (
		<>
			<div className="flex items-center justify-between gap-3">
				<Typography variant="sm" color="muted">
					{copy.voicesStep.minimumScenesNotice}
				</Typography>
				{isEditable ? (
					<Button
						variant="outline"
						size="sm"
						leftIcon={Plus}
						onClick={onAddScene}
						disabled={isSceneInteractionLocked}
					>
						{copy.voicesStep.addScene}
					</Button>
				) : null}
			</div>

			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<div key={scene.id} className="flex flex-col gap-2">
						<SceneEditor
							scene={scene}
							index={index}
							isGeneratingAudio={generatingIds.has(scene.id)}
							readOnly={!isEditable}
							disableAudioGeneration={isSceneInteractionLocked}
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
						{isEditable ? (
							<div className="flex justify-end">
								<Button
									variant="ghost"
									size="sm"
									leftIcon={Trash2}
									onClick={() => onRemoveScene(index)}
									disabled={!canRemoveScene}
								>
									{copy.voicesStep.removeScene}
								</Button>
							</div>
						) : null}
					</div>
				))}
			</div>

			{!hasNarration ? (
				<VideoPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{missingNarrationCount > 0
							? copy.voicesStep.noNarrationPendingNotice(missingNarrationCount)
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
								disabled={isSceneInteractionLocked}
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
					isReviewMode
						? undefined
						: !isStepReady || isSceneInteractionLocked
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
