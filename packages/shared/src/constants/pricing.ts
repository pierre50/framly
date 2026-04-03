export interface PlanLimits {
	maxAnalyses: number;
	maxFilesPerAnalysis: number;
	canExportPdf: boolean;
}

export const FREE_PLAN = {
	id: "free",
	title: "Découverte",
	subtitle: "Testez la puissance de l'IA gratuitement",
	price: "0",
	unit: "/toujours",
	limits: {
		maxAnalyses: 3,
		maxFilesPerAnalysis: 10,
		canExportPdf: true,
	},
	features: [
		"3 analyses offertes",
		"Analyse de devis",
		"Estimation de travaux",
		"Comparaison automatique gratuite",
		"Export PDF",
	],
};

export const SUBSCRIPTION_PLANS = [
	{
		id: "pro",
		title: "Pro",
		subtitle: "Pour aller plus loin sans limites",
		stripePriceId: "price_1SyNPBBEqMb6zoEN3lgerGZG",
		price: "29",
		unit: "/mois",
		limits: {
			maxAnalyses: -1,
			maxFilesPerAnalysis: -1,
			canExportPdf: true,
		},
		features: [
			"Analyses illimitées",
			"Comparaison automatique gratuite",
			"Support prioritaire",
			"Export PDF",
		],
	},
];
