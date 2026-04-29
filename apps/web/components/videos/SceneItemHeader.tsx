"use client";

import { getVideoUiCopy } from "@framly/shared";
import type { SceneStatus } from "@framly/shared";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { SceneStatusBadge } from "./SceneStatusBadge";

interface SceneItemHeaderProps {
	index: number;
	status: SceneStatus;
	duration?: number;
	canMoveUp?: boolean;
	canMoveDown?: boolean;
	moveDisabled?: boolean;
	onMoveUp?: () => void;
	onMoveDown?: () => void;
}

export function SceneItemHeader({
	index,
	status,
	duration,
	canMoveUp = false,
	canMoveDown = false,
	moveDisabled = false,
	onMoveUp,
	onMoveDown,
}: SceneItemHeaderProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const showMoveControls = Boolean(onMoveUp || onMoveDown);

	return (
		<>
			<div className="flex min-w-0 items-center gap-2">
				<Typography variant="sm" className="font-semibold text-foreground/80">
					{copy.sceneItemHeader.scenePrefix} {index + 1}
				</Typography>
				{typeof duration === "number" ? (
					<span
						className="inline-flex items-center rounded-full border border-border/70 bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
						title={`${copy.storyboardStep.durationLabel}: ${duration}s`}
					>
						{duration}s
					</span>
				) : null}
			</div>
			<div className="flex items-center gap-2">
				{showMoveControls ? (
					<div className="flex items-center gap-1">
						<Button
							type="button"
							variant="ghost"
							size="smallicon"
							aria-label={copy.storyboardStep.moveSceneUp}
							disabled={!canMoveUp || moveDisabled}
							onClick={onMoveUp}
						>
							<ChevronUp />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="smallicon"
							aria-label={copy.storyboardStep.moveSceneDown}
							disabled={!canMoveDown || moveDisabled}
							onClick={onMoveDown}
						>
							<ChevronDown />
						</Button>
					</div>
				) : null}
				<SceneStatusBadge status={status} />
			</div>
		</>
	);
}
