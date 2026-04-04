export interface PlanLimits {
	maxAnalyses: number;
	maxFilesPerAnalysis: number;
	canExportPdf: boolean;
}

export const FREE_PLAN = {
	id: "free",
	title: "Starter",
	subtitle: "Decouvrez le studio video sans payer",
	price: "0",
	unit: "/toujours",
	limits: {
		maxAnalyses: 3,
		maxFilesPerAnalysis: 10,
		canExportPdf: true,
	},
	features: [
		"3 generations offertes",
		"Creation de videos a partir d'un prompt",
		"Templates educatif, cinema et anime",
		"Suivi des etapes de generation",
		"Assemblage video final",
	],
};

export const SUBSCRIPTION_PLANS = [
	{
		id: "pro",
		title: "Pro",
		subtitle: "Pour creer regulierement sans friction",
		stripePriceId: "price_1SyNPBBEqMb6zoEN3lgerGZG",
		price: "29",
		unit: "/mois",
		limits: {
			maxAnalyses: -1,
			maxFilesPerAnalysis: -1,
			canExportPdf: true,
		},
		features: [
			"Generations illimitees",
			"Workflow complet de creation video",
			"Support prioritaire",
			"Acces continu au studio",
		],
	},
];
