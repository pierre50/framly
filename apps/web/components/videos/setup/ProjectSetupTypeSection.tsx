"use client";

import type { VideoUiCopy, VideoVisualStyle } from "@framly/shared";
import { normalizeVideoVisualStyle } from "@framly/shared";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import {
	isTypeSelected,
	ProjectSetupOptionIcon,
	VISUAL_STYLE_ICONS,
} from "@/components/videos/projectSetup.helpers";

interface ProjectSetupTypeSectionProps {
	copy: VideoUiCopy;
	visualStyleOptions: Array<{
		id: VideoVisualStyle;
		label: string;
		description: string;
	}>;
	currentVisualStyle: VideoVisualStyle;
	hasSelectedType: boolean;
	requireTypeSelection: boolean;
	isReadOnly: boolean;
	typeHelperText: string | null;
	onSelectType: (visualStyle: VideoVisualStyle) => void;
}

export function ProjectSetupTypeSection({
	copy,
	visualStyleOptions,
	currentVisualStyle,
	hasSelectedType,
	requireTypeSelection,
	isReadOnly,
	typeHelperText,
	onSelectType,
}: ProjectSetupTypeSectionProps) {
	return (
		<FormField
			id="visual-style"
			label={copy.videoSetup.typeLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.typeHelp}
				</Typography>
			}
		>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-3">
				{visualStyleOptions.map((option) => {
					const optionId = normalizeVideoVisualStyle(option.id);
					const selected = isTypeSelected({
						optionId,
						currentVisualStyle,
						hasSelectedType,
						requireTypeSelection,
					});

					return (
						<ToggleButton
							key={option.id}
							selected={selected}
							disabled={isReadOnly}
							onClick={() => onSelectType(optionId)}
							className="flex min-h-28 flex-col gap-2 p-4 text-left"
						>
							<ProjectSetupOptionIcon
								icon={VISUAL_STYLE_ICONS[optionId]}
								selected={selected}
							/>
							<div className="flex flex-col gap-0.5">
								<span className="text-sm font-semibold">{option.label}</span>
								<span className="text-xs leading-snug text-muted-foreground">
									{option.description}
								</span>
							</div>
						</ToggleButton>
					);
				})}
			</div>
			{typeHelperText && !hasSelectedType ? (
				<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-dashed border-border/70 bg-muted/20 p-3">
					<Typography variant="sm" color="muted">
						{typeHelperText}
					</Typography>
				</div>
			) : null}
		</FormField>
	);
}
