"use client";

import { AlertCircle, ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { PdfPreview } from "./PdfPreview";
import { Typography } from "./Typography";

interface SecureMediaProps {
	url: string;
	type?: string;
	alt?: string;
	className?: string;
	maxPages?: number;
}

const ImageGhost = ({
	className,
	label,
}: {
	className?: string;
	label: string;
}) => (
	<div
		className={`${className} flex self-center flex-col items-center justify-center min-h-[inherit] w-full p-4 text-center`}
	>
		<div className="flex flex-col items-center gap-1">
			<div className="p-4 bg-muted/50 rounded-full">
				<ImageIcon className="w-8 h-8 opacity-20" />
			</div>
			<div className="space-y-1">
				<Typography color="muted" variant="sm">
					{label}
				</Typography>
			</div>
		</div>
	</div>
);

export const SecureMedia = ({
	url,
	type,
	alt,
	className,
	maxPages,
}: SecureMediaProps) => {
	const { copy } = useLanguage();
	const [blobUrl, setBlobUrl] = useState<string>("");
	const [status, setStatus] = useState<"loading" | "error" | "success">(
		"loading",
	);

	// biome-ignore lint/correctness/useExhaustiveDependencies:blobUrl is managed via cleanup to avoid infinite loops
	useEffect(() => {
		if (!url) return;

		if (url.startsWith("blob:")) {
			setBlobUrl(url);
			setStatus("success");
			return;
		}

		const loadMedia = async () => {
			try {
				setStatus("loading");
				const blob = await apiClient.get(url);

				const objectUrl = URL.createObjectURL(blob as Blob);
				setBlobUrl(objectUrl);
				setStatus("success");
			} catch (err) {
				console.error("Erreur de chargement média sécurisé:", err);
				setStatus("error");
			}
		};

		loadMedia();

		return () => {
			if (blobUrl && !blobUrl.startsWith("blob:")) URL.revokeObjectURL(blobUrl);
		};
	}, [url]);

	if (status === "error") {
		return (
			<div className="self-center">
				<div className="flex flex-col items-center gap-1">
					<div className="p-4 bg-muted/50 rounded-full">
						<AlertCircle className="w-8 h-8 opacity-20" />
					</div>
					<div className="space-y-1">
						<Typography color="muted" variant="sm">
							{copy.app.ui.secureMedia.loadError}
						</Typography>
					</div>
				</div>
			</div>
		);
	}

	if (type === "application/pdf") {
		return (
			<div className="group relative cursor-pointer w-full text-left focus:outline-none focus:ring-2 focus:ring-primary">
				<PdfPreview url={url} maxPages={maxPages} />
			</div>
		);
	}

	if (status === "loading") {
		return (
			<ImageGhost
				label={copy.app.ui.secureMedia.analyzing}
				className={className}
			/>
		);
	}

	return (
		<img
			src={blobUrl}
			alt={alt || copy.app.ui.secureMedia.alt}
			className={`${className} object-cover`}
		/>
	);
};
