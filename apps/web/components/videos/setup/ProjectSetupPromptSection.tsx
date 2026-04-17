"use client";

import type { VideoUiCopy } from "@framly/shared";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";

interface ProjectSetupPromptSectionProps {
	copy: VideoUiCopy;
	prompt: string;
	promptPlaceholder: string;
	isReadOnly: boolean;
	promptMaxLength: number;
	promptMinLength: number;
	promptIsTooShort: boolean;
	promptIsSensitive: boolean;
	remainingPromptCharacters: number;
	trimmedPromptLength: number;
	onCopyPrompt: () => void;
	onPromptChange: (value: string) => void;
}

export function ProjectSetupPromptSection({
	copy,
	prompt,
	promptPlaceholder,
	isReadOnly,
	promptMaxLength,
	promptMinLength,
	promptIsTooShort,
	promptIsSensitive,
	remainingPromptCharacters,
	trimmedPromptLength,
	onCopyPrompt,
	onPromptChange,
}: ProjectSetupPromptSectionProps) {
	return (
		<FormField
			id="prompt"
			label={copy.videoSetup.ideaLabel}
			action={
				<div className="flex items-center gap-2">
					<Button
						type="button"
						size="smallicon"
						variant="ghost"
						onClick={onCopyPrompt}
						disabled={prompt.length === 0}
						title={copy.videoSetup.copyPrompt}
						aria-label={copy.videoSetup.copyPrompt}
					>
						<Copy />
					</Button>
					<span className="text-xs text-muted-foreground">
						{copy.videoSetup.promptCharacterCount(prompt.length, promptMaxLength)}
					</span>
				</div>
			}
		>
			<Textarea
				id="prompt"
				placeholder={promptPlaceholder}
				className="min-h-30 resize-y text-base"
				minLength={promptMinLength}
				maxLength={promptMaxLength}
				value={prompt}
				disabled={isReadOnly}
				error={promptIsSensitive}
				onChange={(event) => onPromptChange(event.target.value)}
			/>
			{promptIsSensitive ? (
				<Typography variant="sm" color="muted" className="mt-2">
					{copy.videoSetup.sensitivePromptHint}
				</Typography>
			) : promptIsTooShort ? (
				<Typography variant="sm" color="muted" className="mt-2">
					{copy.videoSetup.promptCharactersRemaining(remainingPromptCharacters)}
				</Typography>
			) : trimmedPromptLength === 0 ? (
				<Typography variant="sm" color="muted" className="mt-2">
					{copy.videoSetup.promptMinLength(promptMinLength)}
				</Typography>
			) : null}
		</FormField>
	);
}
