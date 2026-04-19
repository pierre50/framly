"use client";

import type { TargetDurationOption, VideoUiCopy } from "@framly/shared";
import { TARGET_DURATION_OPTIONS } from "@framly/shared";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";

interface ProjectSetupDurationSectionProps {
	copy: VideoUiCopy;
	targetDurationSeconds: TargetDurationOption;
	recommendedDuration: TargetDurationOption;
	recommendedDurationReason: string;
	isReadOnly: boolean;
	onTargetDurationChange: (duration: TargetDurationOption) => void;
	onApplyRecommendedDuration: () => void;
}

export function ProjectSetupDurationSection({
	copy,
	targetDurationSeconds,
	recommendedDuration,
	recommendedDurationReason,
	isReadOnly,
	onTargetDurationChange,
	onApplyRecommendedDuration,
}: ProjectSetupDurationSectionProps) {
	const shouldShowRecommendedDuration =
		!isReadOnly && targetDurationSeconds !== recommendedDuration;

	return (
		<FormField
			id="target-duration"
			label={copy.videoSetup.targetDurationLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.targetDurationHelp}
				</Typography>
			}
		>
			<div className="flex flex-wrap gap-2">
				{TARGET_DURATION_OPTIONS.map((duration) => (
					<ToggleButton
						key={duration}
						selected={targetDurationSeconds === duration}
						disabled={isReadOnly}
						onClick={() => onTargetDurationChange(duration)}
						className="h-10 min-w-16 px-3 text-sm"
					>
						{duration}s
					</ToggleButton>
				))}
			</div>
			{shouldShowRecommendedDuration ? (
				<div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-primary/15 bg-primary/5 px-4 py-3">
					<div className="flex min-w-0 flex-1 flex-col gap-1">
						<div className="flex items-center gap-2">
							<Badge variant="secondary">
								{copy.videoSetup.recommendedDurationBadge}
							</Badge>
							<Typography variant="sm" className="font-medium">
								{copy.videoSetup.recommendedDurationLabel(recommendedDuration)}
							</Typography>
						</div>
						<Typography variant="sm" color="muted">
							{recommendedDurationReason}
						</Typography>
					</div>
					<Button
						variant="outline"
						size="sm"
						disabled={isReadOnly}
						onClick={onApplyRecommendedDuration}
					>
						{copy.videoSetup.applyRecommendedDuration}
					</Button>
				</div>
			) : null}
		</FormField>
	);
}
