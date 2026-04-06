"use client";

import type { SceneStatus } from "@framly/shared";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { getSceneStatusLabel, sceneStatusBadgeClasses } from "./videoStyles";

function StatusIcon({ status }: { status: SceneStatus }) {
	if (
		status === "generating_audio" ||
		status === "generating_image" ||
		status === "generating_video"
	)
		return <Loader2 className="h-3 w-3 animate-spin" />;
	if (status === "done") return <CheckCircle2 className="h-3 w-3" />;
	if (status === "error") return <XCircle className="h-3 w-3" />;
	return null;
}

export function SceneStatusBadge({ status }: { status: SceneStatus }) {
	const { language } = useLanguage();
	const labels = getSceneStatusLabel(language);

	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full",
				sceneStatusBadgeClasses[status],
			)}
		>
			<StatusIcon status={status} />
			{labels[status]}
		</span>
	);
}
