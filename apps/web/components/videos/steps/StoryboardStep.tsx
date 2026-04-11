"use client";

import type { StoryboardSceneBrief } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { ProjectStepFooter } from "./ProjectStepFooter";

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
	continueDisabledOverride?: boolean;
}

const DURATION_OPTIONS = [5, 7, 10] as const;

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
	continueDisabledOverride,
}: StoryboardStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const totalDuration = scenes.reduce((sum, scene) => sum + scene.duration, 0);
	const durationDelta = totalDuration - targetDurationSeconds;
	const hasEmptyScene = scenes.some((scene) => scene.brief.trim().length === 0);
	const isDurationValid = durationDelta === 0;
	const canAddScene = scenes.length < 7;
	const canRemoveScene = scenes.length > 1;
	const canContinue =
		!isLoading &&
		isDurationValid &&
		!hasEmptyScene &&
		!continueDisabledOverride;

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
							<Typography variant="sm">{copy.storyboardStep.briefLabel}</Typography>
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
							<Typography variant="sm">{copy.storyboardStep.durationLabel}</Typography>
							<div className="flex gap-2">
								{DURATION_OPTIONS.map((duration) => (
									<Button
										key={duration}
										type="button"
										variant={scene.duration === duration ? "primary" : "outline"}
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
