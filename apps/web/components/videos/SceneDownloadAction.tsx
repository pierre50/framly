"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { downloadProjectAsset } from "@/lib/download";
import { cn } from "@/lib/utils";

interface SceneDownloadActionProps {
	projectId: string;
	sceneIndex: number;
	asset: "image" | "video" | "audio";
	label: string;
	fileName: string;
	className?: string;
}

export function SceneDownloadAction({
	projectId,
	sceneIndex,
	asset,
	label,
	fileName,
	className,
}: SceneDownloadActionProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const [isDownloading, setIsDownloading] = useState(false);

	async function handleDownload(event: React.MouseEvent<HTMLButtonElement>) {
		event.preventDefault();

		if (
			isDownloading ||
			typeof document === "undefined" ||
			typeof window === "undefined"
		) {
			return;
		}

		setIsDownloading(true);

		try {
			await downloadProjectAsset(
				`/projects/${projectId}/scenes/${sceneIndex}/download?asset=${asset}`,
				fileName,
			);
		} catch {
			toast.error(copy.sceneCard.downloadError);
		} finally {
			setIsDownloading(false);
		}
	}

	return (
		<button
			type="button"
			onClick={handleDownload}
			disabled={isDownloading}
			className={cn(
				"flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60",
				className,
			)}
		>
			{isDownloading ? (
				<Loader2 className="h-3 w-3 animate-spin" />
			) : (
				<Download className="h-3 w-3" />
			)}
			{label}
		</button>
	);
}
