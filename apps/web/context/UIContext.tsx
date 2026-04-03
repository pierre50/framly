import type {
	ComparisonAnalysis,
	ProjectAnalysis,
	QuoteAnalysis,
	SimulationAnalysis,
} from "@framly/shared";
import { createContext, useContext, useState } from "react";
import { ComparisonDetail } from "@/components/dashboard/ComparisonDetail/ComparisonDetail";
import { QuoteAnalysisDetail } from "@/components/dashboard/QuoteAnalysisDetail/QuoteAnalysisDetail";
import { SimulationDetail } from "@/components/dashboard/SimulationDetail/SimulationDetail";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/Sheet";

export type AnyAnalysis =
	| ProjectAnalysis<SimulationAnalysis.Data>
	| ProjectAnalysis<QuoteAnalysis.Data>
	| ProjectAnalysis<ComparisonAnalysis.Data>;

const UIContext = createContext<{
	openAnalysis: (analysis: AnyAnalysis) => void;
} | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
	const [activeAnalysis, setActiveAnalysis] = useState<AnyAnalysis | null>(
		null,
	);

	const openAnalysis = (analysis: AnyAnalysis) => setActiveAnalysis(analysis);

	return (
		<UIContext.Provider value={{ openAnalysis }}>
			{children}

			<Sheet
				open={!!activeAnalysis}
				onOpenChange={() => setActiveAnalysis(null)}
			>
				<SheetContent
					variant="blank"
					className="sm:max-w-[800px] overflow-y-auto"
				>
					<SheetTitle className="sr-only">Détail de l’analyse</SheetTitle>

					{activeAnalysis?.type === "simulation" && (
						<SimulationDetail
							analysis={
								activeAnalysis as ProjectAnalysis<SimulationAnalysis.Data>
							}
						/>
					)}
					{activeAnalysis?.type === "quote_analysis" && (
						<QuoteAnalysisDetail
							analysis={activeAnalysis as ProjectAnalysis<QuoteAnalysis.Data>}
						/>
					)}
					{activeAnalysis?.type === "comparison" && (
						<ComparisonDetail
							analysis={
								activeAnalysis as ProjectAnalysis<ComparisonAnalysis.Data>
							}
						/>
					)}
				</SheetContent>
			</Sheet>
		</UIContext.Provider>
	);
}

export const useUI = () => {
	const context = useContext(UIContext);
	if (!context) {
		return {
			openAnalysis: () => {},
		};
	}
	return context;
};
