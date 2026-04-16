"use client";

import type { VideoTemplate, VideoUiCopy } from "@framly/shared";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import {
	ProjectSetupOptionIcon,
	TEMPLATE_ICONS,
} from "@/components/videos/projectSetup.helpers";

interface TemplateMetaOption {
	id: VideoTemplate;
	label: string;
	description: string;
	example: string;
}

interface ProjectSetupTemplateSectionProps {
	copy: VideoUiCopy;
	template: VideoTemplate;
	templateMeta: TemplateMetaOption[];
	isReadOnly: boolean;
	onTemplateChange: (template: VideoTemplate) => void;
}

export function ProjectSetupTemplateSection({
	copy,
	template,
	templateMeta,
	isReadOnly,
	onTemplateChange,
}: ProjectSetupTemplateSectionProps) {
	return (
		<FormField
			id="template"
			label={copy.videoSetup.imageStyleLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.imageStyleHelp}
				</Typography>
			}
		>
			<div className="grid grid-cols-3 gap-3">
				{templateMeta.map((item) => {
					const selected = template === item.id;

					return (
						<ToggleButton
							key={item.id}
							selected={selected}
							disabled={isReadOnly}
							onClick={() => onTemplateChange(item.id)}
							className="flex flex-col gap-2 p-4 text-left"
						>
							<ProjectSetupOptionIcon
								icon={TEMPLATE_ICONS[item.id]}
								selected={selected}
							/>
							<div className="flex flex-col gap-0.5">
								<span className="text-sm font-semibold">{item.label}</span>
								<span className="text-xs leading-snug text-muted-foreground">
									{item.description}
								</span>
								<span className="mt-1 text-xs text-muted-foreground/70">
									{item.example}
								</span>
							</div>
						</ToggleButton>
					);
				})}
			</div>
		</FormField>
	);
}
