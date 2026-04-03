import type { Message, ProjectAnalysisType } from "../types";

/**
 * Calcule le coût en crédits d'une analyse basée sur le contexte des messages.
 * Centralise la logique pour le Backend et le Frontend.
 */
export const calculateAnalysisCost = (
	messages: Message[],
	activeGroupId: string | null,
	type?: ProjectAnalysisType,
): number => {
	if (type === "quote_analysis") return 5;

	const hasFiles = messages.some(
		(m) =>
			m.groupId === activeGroupId && m.type === "file" && !!m.fileData?.url,
	);

	return hasFiles ? 5 : 1;
};
