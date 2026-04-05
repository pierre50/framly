"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { useVideos } from "@/context/VideosContext";
import { cn } from "@/lib/utils";
import { Button } from "../ui/Button";

interface VideoFavoriteButtonProps {
	videoId: string;
	isFavorite: boolean;
	onChange?: (nextValue: boolean) => void;
	className?: string;
}

export function VideoFavoriteButton({
	videoId,
	isFavorite,
	onChange,
	className,
}: VideoFavoriteButtonProps) {
	const { toggleFavorite } = useVideos();
	const [isPending, setIsPending] = useState(false);

	const handleToggle = async () => {
		if (isPending) return;

		const nextValue = !isFavorite;
		setIsPending(true);
		onChange?.(nextValue);

		try {
			await toggleFavorite(videoId, nextValue);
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
			aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
			title={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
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
