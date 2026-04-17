"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { useLanguage } from "@/context/LanguageContext";

interface MediaPreviewModalProps {
	preview: { url: string; type: "image" | "video"; label: string } | null;
	onClose: () => void;
}

export function MediaPreviewModal({
	preview,
	onClose,
}: MediaPreviewModalProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	return (
		<Dialog open={preview !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-w-3xl p-0 overflow-hidden bg-black border-0">
				<DialogTitle className="sr-only">
					{preview
						? `${copy.scenePreview.previewTitlePrefix} ${preview.label}`
						: copy.scenePreview.mediaPreview}
				</DialogTitle>
				{preview?.type === "video" ? (
					// biome-ignore lint/a11y/useMediaCaption: preview modal
					<video
						key={preview.url}
						src={preview.url}
						controls
						loop
						autoPlay
						className="w-full max-h-[80vh] object-contain"
					/>
				) : preview?.type === "image" ? (
					// biome-ignore lint/performance/noImgElement: preview modal
					<img
						key={preview.url}
						src={preview.url}
						alt={preview.label}
						className="w-full max-h-[80vh] object-contain"
					/>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
