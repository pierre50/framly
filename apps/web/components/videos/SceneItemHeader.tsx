"use client";

import { getVideoUiCopy } from "@framly/shared";
import type { SceneStatus } from "@framly/shared";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { SceneStatusBadge } from "./SceneStatusBadge";

interface SceneItemHeaderProps {
	index: number;
	status: SceneStatus;
}

export function SceneItemHeader({ index, status }: SceneItemHeaderProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	return (
		<>
			<Typography variant="sm" className="font-semibold text-foreground/80">
				{copy.sceneItemHeader.scenePrefix} {index + 1}
			</Typography>
			<SceneStatusBadge status={status} />
		</>
	);
}
