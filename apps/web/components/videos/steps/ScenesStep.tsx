"use client";

import type { DecomposedScene, ProjectLanguage } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { ProjectPhaseNotice } from "@/components/videos/ProjectPhaseNotice";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";

interface ScenesStepProps {
	projectId: string;
	scenes: DecomposedScene[];
	hasNarration: boolean;
	subtitleEnabled: boolean;
	narrationLanguage: ProjectLanguage;
	generatingIds: Set<string>;
	isEditable: boolean;
	isReviewMode: boolean;
	isGeneratingAllAudio: boolean;
	isGenerationBusy: boolean;
	isCancellingGeneration?: boolean;
	missingNarrationCount: number;
	invalidNarrationCount: number;
	missingAudioCount: number;
	isStepReady: boolean;
	onBack: () => void;
	onContinue: () => void;
	onCancelGeneration?: () => void;
	onGenerateAllAudio: () => void;
	onResumeCurrentStep: () => void;
	onChangeScene: (index: number, scene: DecomposedScene) => void;
	onMoveScene: (index: number, direction: "up" | "down") => void;
	onBlurScene?: () => void;
	onGenerateAudio: (index: number) => void;
}

export function ScenesStep({
	projectId,
	scenes,
	hasNarration,
	subtitleEnabled,
	narrationLanguage,
	generatingIds,
	isEditable,
	isReviewMode,
	isGeneratingAllAudio,
	isGenerationBusy,
	isCancellingGeneration = false,
	missingNarrationCount,
	invalidNarrationCount,
	missingAudioCount,
	isStepReady,
	onBack,
	onContinue,
	onCancelGeneration,
	onGenerateAllAudio,
	onResumeCurrentStep,
	onChangeScene,
	onMoveScene,
	onBlurScene,
	onGenerateAudio,
}: ScenesStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const isSceneInteractionLocked = isGenerationBusy;

	return (
		<>
			<div className="flex flex-col gap-3">
				{scenes.map((scene, index) => (
					<div key={scene.id} className="flex flex-col gap-2">
						<SceneEditor
							scene={scene}
							index={index}
							sceneCount={scenes.length}
							projectId={projectId}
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
							narrationLanguage={narrationLanguage}
							onChange={(updated) => onChangeScene(index, updated)}
							onBlur={onBlurScene}
							onMoveScene={onMoveScene}
							onGenerateAudio={() => onGenerateAudio(index)}
						/>
					</div>
				))}
			</div>

			{invalidNarrationCount > 0 ? (
				<ProjectPhaseNotice tone="danger">
					<Typography variant="sm" color="muted">
						{copy.voicesStep.narrationTooLongNotice(invalidNarrationCount)}
					</Typography>
				</ProjectPhaseNotice>
			) : !hasNarration ? (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{missingNarrationCount > 0
							? copy.voicesStep.noNarrationPendingNotice(missingNarrationCount)
							: subtitleEnabled
								? copy.voicesStep.noNarrationWithSubtitlesNotice
								: copy.voicesStep.noNarrationNotice}
					</Typography>
				</ProjectPhaseNotice>
			) : missingAudioCount > 0 ? (
				<ProjectPhaseNotice
					action={
						isEditable ? (
							<Button
								variant="outline"
								onClick={onGenerateAllAudio}
								disabled={isSceneInteractionLocked || invalidNarrationCount > 0}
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
				</ProjectPhaseNotice>
			) : (
				<ProjectPhaseNotice tone="success">
					<Typography variant="sm" color="muted">
						{copy.voicesStep.readyNotice}
					</Typography>
				</ProjectPhaseNotice>
			)}

			<ProjectStepFooter
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button variant="outline" onClick={onResumeCurrentStep}>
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
					isReviewMode ? undefined : !isStepReady || isSceneInteractionLocked
				}
				onContinue={isReviewMode ? undefined : onContinue}
			/>
		</>
	);
}
