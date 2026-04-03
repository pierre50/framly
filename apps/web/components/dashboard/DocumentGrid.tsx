"use client";

import type { ProjectFile } from "@framly/shared";
import { cn } from "@/lib/utils";
import { FilePreview } from "./FilePreview";

interface DocumentGridProps {
	files: ProjectFile[];
	columns?: string;
	onDelete?: (fileId: string) => void;
}

export const DocumentGrid = ({
	files,
	columns = "xl:grid-cols-2",
	onDelete,
}: DocumentGridProps) => {
	return (
		<div className={cn("grid grid-cols-1 gap-3", columns)}>
			{files.map((file) => (
				<div
					key={file.id}
					className="animate-in fade-in zoom-in-95 duration-300 h-full"
				>
					<FilePreview
						fileData={{
							id: file.id,
							name: file.name,
							url: file.url,
							type: file.type,
							size: file.size,
						}}
						onDelete={onDelete ? () => onDelete(file.id) : undefined}
					/>
				</div>
			))}
		</div>
	);
};
