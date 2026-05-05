"use client";

import type {
	ProjectCharacterProfile,
	ProjectCharacterReferenceImage,
	StoryboardSceneBrief,
} from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";
import { StoryboardCharactersPanel } from "./StoryboardCharactersPanel";

interface StoryboardStepProps {
	scenes: StoryboardSceneBrief[];
	targetDurationSeconds: number;
	isLoading: boolean;
	onBack: () => void;
	onContinue: () => void;
	onChangeScene: (index: number, scene: StoryboardSceneBrief) => void;
	onAddScene: () => void;
	onRemoveScene: (index: number) => void;
	onMoveScene: (index: number, direction: "up" | "down") => void;
	casting?: ProjectCharacterProfile[];
	characterReferenceImages?: ProjectCharacterReferenceImage[];
	uploadingCharacterId?: string | null;
	deletingReferenceImageId?: string | null;
	onUploadReferenceImage?: (characterId: string, file: File) => Promise<void>;
	onDeleteReferenceImage?: (
		characterId: string,
		referenceImageId: string,
	) => Promise<void>;
	continueDisabledOverride?: boolean;
}

const DURATION_OPTIONS = [3, 5, 7, 10] as const;

function findDurationPlan(
	sceneCount: number,
	targetDurationSeconds: number,
): Array<(typeof DURATION_OPTIONS)[number]> | null {
	const currentPlan: Array<(typeof DURATION_OPTIONS)[number]> = [];

	function backtrack(index: number, totalDuration: number) {
		if (index === sceneCount) {
			return totalDuration === targetDurationSeconds;
		}

		for (const duration of DURATION_OPTIONS) {
			currentPlan.push(duration);
			if (backtrack(index + 1, totalDuration + duration)) {
				return true;
			}
			currentPlan.pop();
		}

		return false;
	}

	return backtrack(0, 0) ? [...currentPlan] : null;
}

export function StoryboardStep({
	scenes,
	targetDurationSeconds,
	isLoading,
	onBack,
	onContinue,
	onChangeScene,
	onAddScene,
	onRemoveScene,
	onMoveScene,
	casting = [],
	characterReferenceImages = [],
	uploadingCharacterId = null,
	deletingReferenceImageId = null,
	onUploadReferenceImage,
	onDeleteReferenceImage,
	continueDisabledOverride,
}: StoryboardStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const totalDuration = scenes.reduce((sum, scene) => sum + scene.duration, 0);
	const durationDelta = totalDuration - targetDurationSeconds;
	const secondsToAdjust = Math.abs(durationDelta);
	const hasEmptyScene = scenes.some((scene) => scene.brief.trim().length === 0);
	const isDurationValid = durationDelta === 0;
	const canAddScene = scenes.length < 10;
	const canRemoveScene = scenes.length > 1;
	const targetSceneIndex = Math.max(scenes.length - 1, 0);
	const targetScene = scenes[targetSceneIndex];
	const suggestedDurationPlan = findDurationPlan(
		scenes.length,
		targetDurationSeconds,
	);
	const canAutoAdjust =
		Boolean(targetScene) && Boolean(suggestedDurationPlan) && !isDurationValid;
	const canContinue =
		!isLoading &&
		isDurationValid &&
		!hasEmptyScene &&
		!continueDisabledOverride;

	function handleAutoAdjustDuration() {
		if (!targetScene || !canAutoAdjust || !suggestedDurationPlan) return;

		for (const [index, duration] of suggestedDurationPlan.entries()) {
			const scene = scenes[index];
			if (!scene || scene.duration === duration) continue;

			onChangeScene(index, {
				...scene,
				order: index + 1,
				duration,
			});
		}
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex items-center justify-end gap-4 rounded-lg border border-border/60 bg-card/60 px-4 py-3">
				<div className="flex flex-col items-end gap-1 text-right">
					<Typography variant="sm">
						{copy.storyboardStep.totalDuration(
							totalDuration,
							targetDurationSeconds,
						)}
					</Typography>
					<Typography
						variant="xs"
						className={
							durationDelta === 0
								? "text-success"
								: durationDelta < 0
									? "text-warning"
									: "text-destructive"
						}
					>
						{durationDelta === 0
							? copy.storyboardStep.durationOk
							: durationDelta < 0
								? copy.storyboardStep.durationTooShort(Math.abs(durationDelta))
								: copy.storyboardStep.durationTooLong(durationDelta)}
					</Typography>
					{durationDelta !== 0 && targetScene ? (
						<div className="flex items-center justify-end gap-2">
							<Typography
								variant="xs"
								className="max-w-xs text-right text-muted-foreground"
							>
								{copy.storyboardStep.durationAdjustmentHint(
									secondsToAdjust,
									targetSceneIndex + 1,
									durationDelta < 0 ? "add" : "remove",
								)}
							</Typography>
							{canAutoAdjust ? (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={handleAutoAdjustDuration}
								>
									{copy.storyboardStep.autoAdjustDuration}
								</Button>
							) : null}
						</div>
					) : null}
				</div>
			</div>

			<div className="flex flex-col gap-4">
				{scenes.map((scene, index) => (
					<div
						key={scene.id ?? `${scene.order}_${index}`}
						className="flex flex-col gap-4 rounded-lg border border-border/60 bg-card/60 p-4"
					>
						<div className="flex items-center justify-between gap-3">
							<Typography variant="h3">
								{copy.storyboardStep.sceneLabel(index + 1)}
							</Typography>
							<div className="flex items-center gap-2">
								<Button
									type="button"
									variant="ghost"
									size="smallicon"
									aria-label={copy.storyboardStep.moveSceneUp}
									disabled={index === 0}
									onClick={() => onMoveScene(index, "up")}
								>
									<ChevronUp />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="smallicon"
									aria-label={copy.storyboardStep.moveSceneDown}
									disabled={index === scenes.length - 1}
									onClick={() => onMoveScene(index, "down")}
								>
									<ChevronDown />
								</Button>
								{canRemoveScene ? (
									<Button
										type="button"
										variant="ghost"
										size="sm"
										leftIcon={Trash2}
										onClick={() => onRemoveScene(index)}
									>
										{copy.storyboardStep.removeScene}
									</Button>
								) : null}
							</div>
						</div>

						<div className="flex flex-col gap-2">
							<Typography variant="sm">
								{copy.storyboardStep.briefLabel}
							</Typography>
							<Textarea
								value={scene.brief}
								onChange={(event) =>
									onChangeScene(index, {
										...scene,
										order: index + 1,
										brief: event.target.value,
									})
								}
								placeholder={copy.storyboardStep.briefPlaceholder}
								className="min-h-28 resize-y text-sm"
							/>
							{scene.brief.trim().length === 0 ? (
								<Typography variant="xs" className="text-destructive">
									{copy.storyboardStep.emptyScene}
								</Typography>
							) : null}
						</div>

						<div className="flex flex-col gap-2">
							<Typography variant="sm">
								{copy.storyboardStep.durationLabel}
							</Typography>
							<div className="flex gap-2">
								{Array.from(new Set([...DURATION_OPTIONS, scene.duration]))
									.sort((left, right) => left - right)
									.map((duration) => (
										<Button
											key={duration}
											type="button"
											variant={
												scene.duration === duration ? "primary" : "outline"
											}
											size="sm"
											className="min-w-14"
											onClick={() =>
												onChangeScene(index, {
													...scene,
													order: index + 1,
													duration,
												})
											}
										>
											{duration}s
										</Button>
									))}
							</div>
						</div>
					</div>
				))}

				<button
					type="button"
					onClick={onAddScene}
					disabled={!canAddScene || isLoading}
					className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border/60 bg-card/60 px-4 py-6 text-center transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
				>
					<div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground">
						<Plus className="h-4.5 w-4.5" />
					</div>
					<div className="flex flex-col gap-1">
						<Typography variant="sm" className="font-medium">
							{copy.storyboardStep.addScene}
						</Typography>
						<Typography variant="xs" color="muted">
							{copy.storyboardStep.addSceneHint}
						</Typography>
					</div>
				</button>
			</div>

			{onUploadReferenceImage && onDeleteReferenceImage ? (
				<StoryboardCharactersPanel
					casting={casting}
					referenceImages={characterReferenceImages}
					copy={copy}
					uploadingCharacterId={uploadingCharacterId}
					deletingReferenceImageId={deletingReferenceImageId}
					onUploadReferenceImage={onUploadReferenceImage}
					onDeleteReferenceImage={onDeleteReferenceImage}
				/>
			) : null}

			<ProjectStepFooter
				onBack={onBack}
				continueLabel={copy.storyboardStep.continue}
				continueDisabled={!canContinue}
				continueLoading={isLoading}
				onContinue={onContinue}
			/>
		</div>
	);
}
