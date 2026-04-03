export namespace ComparisonAnalysis {
	export interface FinalRanking {
		rang: number;
		note: number;
		devis: string;
		justification: string;
	}

	export interface CriticalAlert {
		type: string;
		gravite: "haute" | "moyenne" | "basse" | string;
		description: string;
		devisConcerne: string;
		montantImpacte?: string;
		recommandation?: string;
	}

	export interface DevisDetailedAnalysis {
		devisId: string;
		entreprise?: string;
		totalHt: number;
		totalTtc: number;
		noteGlobale: number;
		conformite?: {
			delais?: boolean;
			garanties?: boolean;
			assurances?: boolean;
			mentionsLegales?: boolean;
		};
		pointsForts?: string[];
		pointsFaibles?: string[];
	}

	export interface ComparisonRow {
		poste: string;
		ecartMax?: string;
		alerte?: string;
		[key: string]: string | number | boolean | null | undefined;
	}

	export interface FinalRecommendation {
		devisRecommande?: string;
		raisons?: string[];
		conditions?: string[];
		alternatives?: string;
	}

	export type Data = {
		syntheseExecutive?: string;
		nextSteps?: string[];
		classementFinal?: FinalRanking[];
		alertesCritiques?: CriticalAlert[];
		analyseParDevis?: DevisDetailedAnalysis[];
		tableauComparatif?: ComparisonRow[];
		recommandationFinale?: FinalRecommendation;
	};

	export type Result = {
		data: Data;
		metadata?: {
			generatedAt: string;
			fullPrompt: { system: string; user: string };
			version: string;
		};
	};
}
