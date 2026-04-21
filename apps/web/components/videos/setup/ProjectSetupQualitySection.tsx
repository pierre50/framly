"use client";

import type { VideoUiCopy } from "@framly/shared";
import { Gauge, Sparkles } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";

interface ProjectSetupQualitySectionProps {
	copy: VideoUiCopy;
	lowQuality: boolean;
	isReadOnly: boolean;
	onLowQualityChange: (lowQuality: boolean) => void;
}

export function ProjectSetupQualitySection({
	copy,
	lowQuality,
	isReadOnly,
	onLowQualityChange,
}: ProjectSetupQualitySectionProps) {
	return (
		<FormField
			id="generation-quality"
			label={copy.videoSetup.qualityLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.qualityHelp}
				</Typography>
			}
		>
			<div className="grid grid-cols-2 gap-3">
				<ToggleButton
					selected={lowQuality}
					disabled={isReadOnly}
					onClick={() => onLowQualityChange(true)}
					className="flex items-start gap-3 p-4 text-left"
				>
					<Gauge className="mt-0.5 h-4 w-4 shrink-0" />
					<div className="flex flex-col gap-0.5">
						<span className="text-sm font-semibold">
							{copy.videoSetup.qualityLow}
						</span>
						<span className="text-xs leading-snug text-muted-foreground">
							{copy.videoSetup.qualityLowDescription}
						</span>
					</div>
				</ToggleButton>
				<ToggleButton
					selected={!lowQuality}
					disabled={isReadOnly}
					onClick={() => onLowQualityChange(false)}
					className="flex items-start gap-3 p-4 text-left"
				>
					<Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
					<div className="flex flex-col gap-0.5">
						<span className="text-sm font-semibold">
							{copy.videoSetup.qualityHigh}
						</span>
						<span className="text-xs leading-snug text-muted-foreground">
							{copy.videoSetup.qualityHighDescription}
						</span>
					</div>
				</ToggleButton>
			</div>
		</FormField>
	);
}
