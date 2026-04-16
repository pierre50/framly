"use client";

import type { VideoCategory, VideoUiCopy } from "@framly/shared";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import {
	CATEGORY_ICONS,
	ProjectSetupOptionIcon,
} from "@/components/videos/projectSetup.helpers";

interface ProjectSetupCategorySectionProps {
	copy: VideoUiCopy;
	categoryOptions: Array<{
		id: VideoCategory;
		label: string;
		description: string;
	}>;
	selectedCategory: VideoCategory | null;
	isReadOnly: boolean;
	onSelectCategory: (category: VideoCategory) => void;
}

export function ProjectSetupCategorySection({
	copy,
	categoryOptions,
	selectedCategory,
	isReadOnly,
	onSelectCategory,
}: ProjectSetupCategorySectionProps) {
	return (
		<FormField
			id="video-category"
			label={copy.videoSetup.categoryLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.categoryHelp}
				</Typography>
			}
		>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-3">
				{categoryOptions.map((option) => (
					<ToggleButton
						key={option.id}
						selected={selectedCategory === option.id}
						disabled={isReadOnly}
						onClick={() => onSelectCategory(option.id)}
						className="flex min-h-24 flex-col gap-2 p-4 text-left"
					>
						<ProjectSetupOptionIcon
							icon={CATEGORY_ICONS[option.id]}
							selected={selectedCategory === option.id}
						/>
						<div className="flex flex-col gap-0.5">
							<span className="text-sm font-semibold">{option.label}</span>
							<span className="text-xs leading-snug text-muted-foreground">
								{option.description}
							</span>
						</div>
					</ToggleButton>
				))}
			</div>
		</FormField>
	);
}
