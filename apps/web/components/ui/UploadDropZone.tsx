"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { IconBox } from "./IconBox";

type UploadDropzoneProps = {
	onFiles: (files: FileList) => void;
	accept?: string;
	multiple?: boolean;
	disabled?: boolean;
	loading?: boolean;
	title?: string;
	description?: string;
	className?: string;
};

export function UploadDropzone({
	onFiles,
	accept,
	multiple = true,
	disabled = false,
	loading = false,
	title,
	description,
	className,
}: UploadDropzoneProps) {
	const { copy } = useLanguage();
	const inputRef = useRef<HTMLInputElement>(null);
	const [isDragging, setIsDragging] = useState(false);
	const resolvedTitle = title ?? copy.app.ui.uploadDropzone.title;

	const isDisabled = disabled || loading;

	const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
		e.preventDefault();
		setIsDragging(false);
		if (isDisabled) return;
		if (e.dataTransfer.files?.length) {
			onFiles(e.dataTransfer.files);
		}
	};

	const handleDragOver = (e: React.DragEvent<HTMLButtonElement>) => {
		e.preventDefault();
		if (!isDisabled) setIsDragging(true);
	};

	const handleDragLeave = () => setIsDragging(false);

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (isDisabled) return;
		if (e.target.files?.length) {
			onFiles(e.target.files);
		}
		e.target.value = "";
	};

	return (
		<button
			type="button"
			disabled={isDisabled}
			className={cn(
				"border-2 w-full border-dashed rounded-(--radius) p-6 text-center transition-all duration-200",
				"bg-surface-2 border-border",

				isDisabled && "cursor-not-allowed opacity-60",
				!isDisabled &&
					"cursor-pointer hover:border-primary/50 hover:bg-brand-soft/60",
				isDragging &&
					!isDisabled &&
					"border-primary bg-brand-soft scale-[1.02]",

				className,
			)}
			onDrop={handleDrop}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onClick={() => {
				if (!isDisabled) inputRef.current?.click();
			}}
		>
			<input
				ref={inputRef}
				type="file"
				accept={accept}
				multiple={multiple}
				aria-label={resolvedTitle}
				className="hidden"
				onChange={handleInputChange}
				disabled={isDisabled}
			/>

			<IconBox
				variant="glass"
				className="mx-auto mb-2"
				size="xl"
				icon={Upload}
			/>

			<Typography bold>
				{loading ? copy.app.ui.uploadDropzone.loading : resolvedTitle}
			</Typography>

			{description && (
				<Typography variant="sm" color="muted" className="mt-1">
					{description}
				</Typography>
			)}
		</button>
	);
}
