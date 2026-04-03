"use client";

import {
	MAX_FILES,
	MAX_SIZE_MB,
	STORAGE_KEYS,
	validateDevisFile,
} from "@framly/shared";
import { ArrowLeftIcon, FileSearch, FileText, X } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { UploadDropzone } from "@/components/ui/UploadDropZone";
import { apiClient } from "@/lib/api-client";

interface Props {
	onBack: () => void;
	onSuccess: () => void;
}

function formatSize(bytes: number) {
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function MarketingHeroDevisView({ onBack, onSuccess }: Props) {
	const [devisFiles, setDevisFiles] = useState<File[]>([]);

	const addDevisFiles = useCallback((incoming: FileList | File[]) => {
		const valid: File[] = [];
		for (const file of Array.from(incoming)) {
			const validation = validateDevisFile(file);
			if (!validation.isValid) {
				toast.error(validation.error);
				continue;
			}
			valid.push(file);
		}
		setDevisFiles((prev) => {
			const combined = [...prev, ...valid];
			if (combined.length > MAX_FILES) {
				toast.error(`Maximum ${MAX_FILES} fichiers par import`);
				return combined.slice(0, MAX_FILES);
			}
			return combined;
		});
	}, []);

	const handleDevisAnalyze = async () => {
		if (devisFiles.length === 0) return;
		try {
			const formData = new FormData();
			const filesMetadata = devisFiles.map((_, i) => ({
				id: `devis-temp-${i}`,
				groupId: crypto.randomUUID(),
			}));
			formData.append(
				"project",
				JSON.stringify({ currentStep: "START", files: filesMetadata }),
			);
			for (const file of devisFiles) formData.append("files", file);

			const response = await apiClient.post("/projects", formData, true);
			const newProject = response.data;
			const fileIds: string[] = response.fileIds ?? [];

			localStorage.setItem(STORAGE_KEYS.TEMP_PROJECT_ID, newProject.id);
			localStorage.setItem(STORAGE_KEYS.TEMP_REDIRECT_SUFFIX, "/devis");
			if (fileIds.length > 0) {
				localStorage.setItem(
					STORAGE_KEYS.TEMP_DEVIS_FILE_IDS,
					JSON.stringify(fileIds),
				);
			}
		} catch (error) {
			console.error(error);
			toast.error("Une erreur est survenue lors de la création du projet.");
			return;
		}
		onSuccess();
	};

	return (
		<div className="w-full max-w-2xl animate-in fade-in zoom-in-95 duration-300 space-y-3">
			<UploadDropzone
				accept="application/pdf"
				onFiles={addDevisFiles}
				title="Déposez vos devis PDF ici"
				description={`ou cliquez pour sélectionner — max ${MAX_FILES} fichiers, ${MAX_SIZE_MB} Mo chacun`}
				className="rounded-2xl p-10 backdrop-blur-sm"
			/>

			{devisFiles.length > 0 && (
				<div className="space-y-2 bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 p-4">
					{devisFiles.map((file, index) => (
						<div
							key={`${file.name}-${file.size}`}
							className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/40"
						>
							<FileText className="h-4 w-4 text-primary shrink-0" />
							<div className="flex-1 min-w-0 flex justify-center gap-3">
								<Typography variant="sm" className="truncate">
									{file.name}
								</Typography>
								<Typography variant="sm" color="muted">
									{formatSize(file.size)}
								</Typography>
							</div>
							<button
								type="button"
								onClick={() =>
									setDevisFiles((prev) => prev.filter((_, i) => i !== index))
								}
								className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
								aria-label="Supprimer"
							>
								<X className="h-4 w-4" />
							</button>
						</div>
					))}

					<div className="flex justify-end pt-1">
						<Button leftIcon={FileSearch} onClick={handleDevisAnalyze}>
							Analyser{" "}
							{devisFiles.length > 1
								? `${devisFiles.length} devis`
								: "le devis"}
						</Button>
					</div>
				</div>
			)}

			<div className="flex justify-center">
				<Button
					leftIcon={ArrowLeftIcon}
					variant="link"
					className="text-muted-foreground text-sm"
					onClick={onBack}
				>
					Retour
				</Button>
			</div>
		</div>
	);
}
