export const BUILDING_CONTROLS = {
	rge: {
		label: "Certification RGE",
		obligatoire: true,
		impact: "Éligibilité MaPrimeRénov', CEE, éco-PTZ",
	},
	assuranceDecennale: {
		label: "Assurance Décennale",
		obligatoire: true,
		impact: "Protection juridique 10 ans",
	},
	garantieFinanciere: {
		label: "Garantie Financière",
		obligatoire: false,
		impact: "Sécurité en cas de faillite",
	},
	certificatConformite: {
		label: "Certificat de Conformité NF",
		obligatoire: false,
		impact: "Qualité des matériaux",
	},
	performanceThermique: {
		label: "Performance Thermique RT2012",
		obligatoire: false,
		impact: "Respect normes énergétiques",
	},
	detaiAssuranceIncendie: {
		label: "Assurance Incendie Matériaux",
		obligatoire: false,
		impact: "Protection stockage sur site",
	},
};

export const MATERIAL_QUALITY_FR: Record<string, string> = {
	HAUTE: "Haut de gamme",
	CORRECTE: "Correcte",
	BASSE: "Entrée de gamme",
	NON_PRECISÉE: "Non précisée",
};

export const COMPLEXITY_FR: Record<string, string> = {
	simple: "Simple",
	moyenne: "De complexité moyenne",
	complexe: "Techniquement complexe",
};

export const PRICE_FEELING_FR: Record<string, string> = {
	COHERENT: "Cohérent",
	ELEVE: "Elevé",
	BAS: "Bas",
	NON_EVALUABLE: "Non évaluable",
};

export const RECOMMENDATION_FR: Record<string, string> = {
	SIGNER: "Vous pouvez signer",
	NEGOCIER: "Négociation recommandée",
	REFUSER: "Ne pas signer",
};

export const INTENT_FR: Record<string, string> = {
	REPARATION: "Intervention ponctuelle",
	PROJET: "Projet de travaux",
};

export const STANDING_FR: Record<string, string> = {
	LUXE: "Haut de gamme",
	STANDARD: "Standard",
	BAS: "Entrée de gamme",
};
