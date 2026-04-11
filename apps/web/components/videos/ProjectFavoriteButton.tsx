"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Star } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { cn } from "@/lib/utils";
import { Button } from "../ui/Button";

interface ProjectFavoriteButtonProps {
	projectId: string;
	isFavorite: boolean;
	onChange?: (nextValue: boolean) => void;
	className?: string;
}

export function ProjectFavoriteButton({
	projectId,
	isFavorite,
	onChange,
	className,
}: ProjectFavoriteButtonProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const { toggleFavorite } = useProjects();
	const [isPending, setIsPending] = useState(false);

	const handleToggle = async () => {
		if (isPending) return;

		const nextValue = !isFavorite;
		setIsPending(true);
		onChange?.(nextValue);

		try {
			await toggleFavorite(projectId, nextValue);
		} catch {
			onChange?.(isFavorite);
		} finally {
			setIsPending(false);
		}
	};

	return (
		<Button
			type="button"
			size="icon"
			variant={isFavorite ? "primaryGlass" : "ghost"}
			loading={isPending}
			onClick={(event) => {
				event.preventDefault();
				event.stopPropagation();
				void handleToggle();
			}}
			aria-label={
				isFavorite ? copy.favoriteButton.remove : copy.favoriteButton.add
			}
			title={isFavorite ? copy.favoriteButton.remove : copy.favoriteButton.add}
			className={cn(
				"shrink-0",
				isFavorite && "[&_svg]:fill-current",
				className,
			)}
		>
			<Star />
		</Button>
	);
}
