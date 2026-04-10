"use client";

import type { StoryboardSceneBrief } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

interface StoryboardStepProps {
	scenes: StoryboardSceneBrief[];
	targetDurationSeconds: number;
	isLoading: boolean;
	onBack: () => void;
	onContinue: () => void;
	onChangeScene: (index: number, scene: StoryboardSceneBrief) => void;
	onAddScene: () => void;
	onRemoveScene: (index: number) => void;
	hideBackButton?: boolean;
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
	hideBackButton = false,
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
			<div className="flex items-start justify-between gap-4 rounded-lg border border-border/60 bg-card/60 p-4">
				<div className="flex flex-col gap-1">
					<Typography variant="h3">{copy.storyboardStep.title}</Typography>
					<Typography variant="sm" color="muted">
						{copy.storyboardStep.subtitle}
					</Typography>
				</div>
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
								? "text-emerald-600"
								: durationDelta < 0
									? "text-amber-600"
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
			</div>

			<div className="flex items-center justify-between gap-3">
				<Button
					type="button"
					variant="outline"
					leftIcon={Plus}
					onClick={onAddScene}
					disabled={!canAddScene || isLoading}
				>
					{copy.storyboardStep.addScene}
				</Button>

				<div className="flex gap-3">
					{hideBackButton ? null : (
						<Button
							type="button"
							variant="ghost"
							onClick={onBack}
							disabled={isLoading}
						>
							{copy.storyboardStep.backToBrief}
						</Button>
					)}
					<Button type="button" onClick={onContinue} loading={isLoading} disabled={!canContinue}>
						{copy.storyboardStep.continue}
					</Button>
				</div>
			</div>
		</div>
	);
}
