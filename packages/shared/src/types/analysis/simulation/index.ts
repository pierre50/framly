export namespace SimulationAnalysis {
	export type AideFinanciere = {
		nom: string;
		montantMin: number;
		montantMax: number;
		condition: string;
		source: string;
	};

	export interface Result {
		data?: Data;
		metadata?: Metadata;
		userError?: string;
	}

	export interface Entete {
		titre?: string;
		localisationStylisee?: string;
		syntheseProjet?: string;
	}

	export interface activeWorkTypes {
		workType: string;
		confidence: number;
		pourcentage: number;
	}

	export interface Classification {
		intent: "REPARATION" | "PROJET";
		standing: "LUXE" | "STANDARD" | "BAS";
		isEmergency: boolean;
		estimatedSize: "PETIT" | "MOYEN" | "GROS";
		confidence: number;
		commentaire?: string;
		activeWorkTypes: activeWorkTypes[];
	}

	export interface Data {
		entete?: Entete;
		classification?: Classification;
		expertiseVisuelle?: string;
		conseilsTechniques?: string[];
		scenariosDecouverte?: RiskScenario[];
		metreEstime?: EstimatedMeasurements;
		chiffrage?: FinancialSimulation;
		fiabilite?: ReliabilityInfo;
		aidesFinancieres?: AideFinanciere[];
	}

	export interface RiskScenario {
		risque?: string;
		impact?: string;
		probabilite?: string;
		causeProbable?: string;
		impactBudgetaire?: string;
	}

	export interface EstimatedMeasurements {
		items: MetreItem[];
		remarque?: string;
	}

	export interface MetreItem {
		label: string;
		valeur: string;
		precision?: string | null;
		description?: string;
	}

	export interface FinancialSimulation {
		tva?: number;
		tauxTva?: number;
		totalHtProbable?: number;
		totalTtcProbable?: number;
		fourchetteEstimation?: PriceRange;
		detailsGeneraux?: SimulationItem[];
	}
	export interface PriceRange {
		min?: number;
		max?: number;
	}

	export interface SimulationItem {
		item?: string;
		quantite?: string;
		remarque?: string;
		totalHt?: string;
		fournitures?: string;
		tauxHoraire?: string;
		tempsEstime?: string;
		estimationPaliers?: string;
	}

	export interface ReliabilityInfo {
		indice?: number;
		niveauRisque?: "STABLE" | "INCERTAIN" | "RISQUÉ";
		facteursLimitants?: string[];
	}

	export interface Metadata {
		generatedAt: string;
		fullPrompt: { system: string; user: string };
		visualAnalysisUsed: boolean;
		correctionPricingApplied: boolean;
		version: string;
	}
}
