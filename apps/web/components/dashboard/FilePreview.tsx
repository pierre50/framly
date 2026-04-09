"use client";

import { Download, Eye, Loader2, Trash2, X } from "lucide-react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/AlertDialog";
import { Button } from "@/components/ui/Button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTrigger,
} from "@/components/ui/Dialog";
import { SecureMedia } from "@/components/ui/SecureMedia";
import { cn } from "@/lib/utils";
import { Card } from "../ui/Card";
import { Typography } from "../ui/Typography";

export interface FileData {
	id: string;
	name: string;
	url: string;
	type: string;
	size?: number | null;
}

interface FilePreviewProps {
	fileData: FileData;
	onDelete?: () => void;
	uploading?: boolean;
}

export const FilePreview = ({
	fileData,
	onDelete,
	uploading,
}: FilePreviewProps) => {
	const handleDownload = (e: React.MouseEvent) => {
		if (uploading) return;
		e.stopPropagation();
		const link = document.createElement("a");
		link.href = fileData.url;
		link.download = fileData.name;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
	};

	return (
		<div
			className={cn(
				"flex flex-col gap-2 w-full max-w-[240px] group relative",
				uploading && "pointer-events-none",
			)}
		>
			<Card className="relative overflow-hidden border-slate-200 shadow-sm">
				<Dialog>
					<DialogTrigger asChild disabled={uploading}>
						<div
							className={cn(
								"relative cursor-pointer w-full h-32 bg-slate-50 flex items-center justify-center overflow-hidden isolate",
								uploading && "cursor-wait",
							)}
						>
							{/* Média avec blur conditionnel */}
							<SecureMedia
								url={fileData.url}
								alt={fileData.name}
								type={fileData.type}
								maxPages={1}
								className={cn(
									"h-full w-full object-cover transition-all duration-700",
									uploading
										? "blur-md scale-110 opacity-50"
										: "scale-100 opacity-100",
								)}
							/>

							{/* Overlay d'uploading (uniquement sur le média) */}
							{uploading && (
								<div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/30 backdrop-blur-[1px]">
									<div className="relative">
										<Loader2 className="h-4 w-4 animate-spin text-primary" />
									</div>
									<Typography
										variant="sm"
										color="primary"
										bold
										className="mt-2 animate-pulse"
									>
										Envoi...
									</Typography>
								</div>
							)}

							{!uploading && (
								<div className="absolute inset-0 bg-black/5 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center z-10">
									<Eye
										className="h-10 w-10 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
										color="white"
									/>
								</div>
							)}
						</div>
					</DialogTrigger>

					<DialogContent className="max-w-[95vw] w-full h-[90vh] p-0 overflow-hidden bg-secondary border-none shadow-2xl flex flex-col gap-3">
						<div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-black/60 to-transparent z-50 flex items-center justify-between px-6 gap-2">
							<div className="flex flex-col min-w-0">
								<Typography
									variant="p"
									color="white"
									className="truncate max-w-md"
								>
									{fileData.name}
								</Typography>
								<Typography variant="xs" color="mutedDark">
									{fileData.size && `${(fileData.size / 1024).toFixed(0)} KB`}
								</Typography>
							</div>

							<div className="flex items-center gap-3 mr-8">
								<Button
									variant="outline"
									size="sm"
									className="text-white"
									onClick={handleDownload}
									leftIcon={Download}
								>
									Télécharger
								</Button>
							</div>

							<DialogClose
								className={cn(
									"absolute right-4 top-4 z-10 rounded-full p-1 cursor-pointer transition-all focus:outline-none disabled:pointer-events-none text-white",
								)}
							>
								<X className="h-4 w-4" strokeWidth={2.5} />{" "}
								<span className="sr-only">Fermer</span>
							</DialogClose>
						</div>

						{/* Zone d'affichage du média */}
						<div
							className={cn(
								"flex-1 w-full flex p-4 pt-20",
								fileData.type === "application/pdf"
									? "items-start justify-center overflow-y-auto"
									: "items-center justify-center overflow-hidden",
							)}
						>
							<div
								className={cn(
									"relative w-full flex justify-center",
									fileData.type === "application/pdf"
										? "h-full min-h-[80vh]"
										: "h-full",
								)}
							>
								<SecureMedia
									url={fileData.url}
									type={fileData.type}
									className={cn(
										"rounded-(--radius) shadow-2xl",
										fileData.type === "application/pdf"
											? "w-full h-full border border-white/10"
											: "max-w-full max-h-full object-contain",
									)}
								/>
							</div>
						</div>
					</DialogContent>
				</Dialog>

				{/* Footer de la Card - Toujours net */}
				<div className="relative flex items-center gap-2 justify-between p-2 px-3 border-t bg-white z-30">
					<div className="flex flex-col min-w-0">
						<Typography variant="p" className="truncate">
							{fileData.name}
						</Typography>
						<Typography variant="sm" color="muted">
							{uploading
								? "Traitement..."
								: fileData.size && `${(fileData.size / 1024).toFixed(0)} KB`}
						</Typography>
					</div>

					<div className="flex gap-1">
						{!uploading && (
							<Button
								variant="outline"
								shape="pill"
								size="icon"
								onClick={handleDownload}
							>
								<Download className="h-4 w-4" />
							</Button>
						)}
						{/* Bouton Delete positionné de manière absolue par rapport à la Card */}
						{onDelete && !uploading && (
							<AlertDialog>
								<AlertDialogTrigger asChild>
									<Button
										variant="destructiveGlass"
										shape="pill"
										size="icon"
										onClick={(e) => e.stopPropagation()}
									>
										<Trash2 className="h-3.5 w-3.5" />
									</Button>
								</AlertDialogTrigger>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle asChild>
											<Typography variant="h3">
												Supprimer le document ?
											</Typography>
										</AlertDialogTitle>
										<Typography variant="p">
											Cette action est irréversible. Le fichier{" "}
											<strong>{fileData.name}</strong> sera définitivement
											supprimé.
										</Typography>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel asChild>
											<Button variant="ghost">Annuler</Button>
										</AlertDialogCancel>
										<AlertDialogAction asChild>
											<Button variant="destructive" onClick={onDelete}>
												Supprimer
											</Button>
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						)}
					</div>
				</div>
			</Card>
		</div>
	);
};
