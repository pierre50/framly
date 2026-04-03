export namespace QuoteAnalysis {
	export interface Poste {
		label: string;
		quantite: number;
		unite?: string;
		prixUnitaireHt: number;
		totalHt: number;
		tva?: number;
		totalTtc: number;
		estVague?: boolean;
		estPhantom?: boolean;
	}

	export interface Acompte {
		percent: number | null;
		montant: number | null;
		echeances: string[];
	}

	export interface Remise {
		percent: number | null;
		montant: number | null;
		motif: string | null;
		dateFinPromo: string | null;
	}

	export interface RawExtraction {
		entreprise: string;
		siret: string;
		soustraitance?: string;
		tvaIntracom?: string;
		adresse: string;
		email: string | null;
		telephone: string | null;
		contactNom: string | null;
		contactTelephone: string | null;
		iban: string | null;
		tva?: number | null;
		tauxTva?: number | null;
		totalTtc: number;
		totalHt: number;
		dateDevis: string | null;
		dateVisite: string | null;
		numeroDevis: string | null;
		validiteJours: number | null;
		expirationDate: string | null;
		ecoContribution: number | null;
		acompte: Acompte;
		remise: Remise;
		postes: Poste[];
		conditionsPaiement: string | null;
		delaiExecution: string | null;
		garanties: string | null;
		mediateur: string | null;
		incoherences: string[];
	}

	export type LegalAudit = {
		siret: string | null;
		healthStatus: "OK" | "CRITICAL";
		siretValid: boolean;
		companyName: string | null;
		address: string | null;
		activityCode: string | null;
		creationDate: string | null;
		isClosed: boolean;
		lastProcedureType?: string;
		historique?: Array<{
			type: string;
			date: string;
			daysAgo: number;
		}>;
		insuranceMention: boolean;
		missingLegalFields: string[];
		assurances?: Array<{
			type: string;
			assureur: string | null;
			numeroPolice: string | null;
			validiteJusquau: string | null;
		}>;
		isRge: boolean;
		rgeMessage: string | null;
		certifications: Array<{
			qualification: string;
			organisme: string;
			dateDebut: string;
			dateFin: string;
		}>;
	};

	export interface TechnicalAnalysis {
		materialQuality: "HAUTE" | "CORRECTE" | "BASSE" | "NON_PRECISÉE";
		priceFeeling: "COHERENT" | "ELEVE" | "BAS" | "NON_EVALUABLE";
		visualSummary: string;
		strengths: string[];
		redFlags: string[];
		missingItems: string[];
	}

	export type Recommendation = "SIGNER" | "NEGOCIER" | "REFUSER";

	export type Verdict = {
		globalScore: number;
		recommendation: Recommendation;
		expertVerdict: string;
	};

	export interface CategoryControls {
		category: string;
		detected: Record<string, boolean>;
		missing: Array<{ label: string; obligatoire: boolean }>;
	}

	export interface Data {
		entete?: {
			titre: string;
		};
		classification?: {
			intent: "REPARATION" | "PROJET";
			standing: "LUXE" | "STANDARD" | "BAS";
			complexity: "simple" | "moyenne" | "complexe";
			activeWorkTypes: Array<{
				workType: string;
				confidence: number;
				pourcentage: number;
			}>;
		};
		rawExtraction: RawExtraction;
		legalAudit: LegalAudit;
		technicalAnalysis: TechnicalAnalysis;
		categoryControls?: CategoryControls;
		verdict: Verdict;
	}

	export interface Result {
		data?: Data;
		metadata?: {
			generatedAt: string;
			fullPrompt: { system: string; user: string };
			version: string;
		};
		userError?: string;
	}
}
