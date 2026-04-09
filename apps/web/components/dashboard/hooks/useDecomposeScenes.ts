"use client";

import type { DecomposedScene, DecomposeVideoBody } from "@framly/shared";
import { useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

export const useDecomposeScenes = () => {
	const [isDecomposing, setIsDecomposing] = useState(false);

	const decomposeScenes = async (payload: DecomposeVideoBody): Promise<DecomposedScene[] | null> => {
		setIsDecomposing(true);
		try {
			const response = await apiClient.post(
				"/projects/decompose",
				payload as unknown as Record<string, unknown>,
			);
			return response.data.scenes as DecomposedScene[];
		} catch (error) {
			console.error("Erreur décomposition:", error);
			toast.error("Impossible de générer les scènes. Réessaie.");
			return null;
		} finally {
			setIsDecomposing(false);
		}
	};

	return { decomposeScenes, isDecomposing };
};
