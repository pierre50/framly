"use client";

import type { DecomposedScene, DecomposeProjectBody } from "@framly/shared";
import { getVideoUiCopy } from "@framly/shared";
import { useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/utils";

export const useDecomposeScenes = () => {
	const [isDecomposing, setIsDecomposing] = useState(false);
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	const decomposeScenes = async (
		payload: DecomposeProjectBody,
	): Promise<
		{ scenes: DecomposedScene[]; traceGroupId?: string } | null
	> => {
		setIsDecomposing(true);
		try {
			const response = await apiClient.post(
				"/projects/decompose",
				payload as unknown as Record<string, unknown>,
			);
			return {
				scenes: response.data.scenes as DecomposedScene[],
				traceGroupId: response.data.traceGroupId as string | undefined,
			};
		} catch (error) {
			console.error("Erreur décomposition:", error);
			toast.error(
				getErrorMessage(error, copy.page.toasts.decomposeError),
			);
			return null;
		} finally {
			setIsDecomposing(false);
		}
	};

	return { decomposeScenes, isDecomposing };
};
