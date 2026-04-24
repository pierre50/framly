"use client";

import {
	getVideoCategoryOptions,
	getVideoUiCopy,
	getVisualStyleCategory,
	getVisualStyleOptions,
	type TargetDurationOption,
	type VideoVisualStyle,
} from "@framly/shared";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

interface ProjectInitSummaryCardProps {
	prompt: string;
	visualStyle: VideoVisualStyle;
	targetDurationSeconds: TargetDurationOption;
}

export function ProjectInitSummaryCard({
	prompt,
	visualStyle,
	targetDurationSeconds,
}: ProjectInitSummaryCardProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const category = getVisualStyleCategory(visualStyle);
	const categoryOptions = getVideoCategoryOptions(language);
	const visualStyleOptions = getVisualStyleOptions(language, category);
	const categoryLabel =
		categoryOptions.find((option) => option.id === category)?.label ?? null;
	const visualStyleLabel =
		visualStyleOptions.find((option) => option.id === visualStyle)?.label ?? null;

	async function handleCopyPrompt() {
		try {
			if (
				typeof navigator === "undefined" ||
				!navigator.clipboard ||
				typeof navigator.clipboard.writeText !== "function"
			) {
				throw new Error("clipboard_unavailable");
			}

			await navigator.clipboard.writeText(prompt);
			toast.success(copy.videoSetup.copyPromptSuccess);
		} catch {
			toast.error(copy.videoSetup.copyPromptError);
		}
	}

	return (
		<div className="rounded-2xl border bg-background/70 p-4 shadow-sm">
			<div className="flex items-start justify-between gap-3">
				<div className="flex flex-col gap-1">
					<Typography variant="sm" bold>
						{copy.page.editBriefTitle}
					</Typography>
					<Typography variant="xs" color="muted">
						{copy.page.editBriefReviewSubtitle}
					</Typography>
				</div>
				<Button
					type="button"
					size="smallicon"
					variant="ghost"
					onClick={handleCopyPrompt}
					title={copy.videoSetup.copyPrompt}
					aria-label={copy.videoSetup.copyPrompt}
				>
					<Copy />
				</Button>
			</div>

			<div className="mt-4 grid gap-3">
				<div className="rounded-xl border bg-muted/20 p-3">
					<Typography variant="xs" color="muted">
						{copy.videoSetup.categoryLabel}
					</Typography>
					<Typography variant="sm" bold className="mt-1 block">
						{categoryLabel ?? "—"}
					</Typography>
				</div>
				<div className="rounded-xl border bg-muted/20 p-3">
					<Typography variant="xs" color="muted">
						{copy.videoSetup.typeLabel}
					</Typography>
					<Typography variant="sm" bold className="mt-1 block">
						{visualStyleLabel ?? "—"}
					</Typography>
				</div>
				<div className="rounded-xl border bg-muted/20 p-3">
					<Typography variant="xs" color="muted">
						{copy.videoSetup.targetDurationLabel}
					</Typography>
					<Typography variant="sm" bold className="mt-1 block">
						{targetDurationSeconds}s
					</Typography>
				</div>
			</div>

			<div className="mt-3 rounded-xl border bg-muted/20 p-3">
				<Typography variant="xs" color="muted">
					{copy.videoSetup.ideaLabel}
				</Typography>
				<Typography variant="sm" className="mt-1 whitespace-pre-wrap">
					{prompt}
				</Typography>
			</div>
		</div>
	);
}
