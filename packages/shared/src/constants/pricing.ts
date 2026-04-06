import type { AppLanguage } from "../i18n/web.js";
import { getWebCopy } from "../i18n/web.js";

export interface PlanLimits {
	maxAnalyses: number;
	maxFilesPerAnalysis: number;
	canExportPdf: boolean;
}

export interface CreditPack {
	id: string;
	credits: number;
	price: string;
	priceCents: number;
	highlight?: boolean;
}

export interface LocalizedFreePlan {
	id: string;
	title: string;
	subtitle: string;
	price: string;
	unit: string;
	includedCredits: number;
	limits: PlanLimits;
	features: string[];
}

export interface LocalizedCreditPack extends CreditPack {
	title: string;
	description: string;
}

export interface SubscriptionPlan {
	id: string;
	stripePriceId: string;
	price: string;
	limits: PlanLimits;
}

export interface LocalizedSubscriptionPlan extends SubscriptionPlan {
	title: string;
	subtitle: string;
	unit: string;
	features: string[];
}

export const VIDEO_PROJECT_CREDIT_COST = 5;

export const FREE_PLAN = {
	id: "free",
	price: "0",
	includedCredits: 5,
	limits: {
		maxAnalyses: 5,
		maxFilesPerAnalysis: 10,
		canExportPdf: true,
	},
};

export const CREDIT_PACKS: CreditPack[] = [
	{
		id: "starter-20",
		credits: 20,
		price: "29",
		priceCents: 2900,
	},
	{
		id: "creator-50",
		credits: 50,
		price: "69",
		priceCents: 6900,
		highlight: true,
	},
	{
		id: "studio-120",
		credits: 120,
		price: "149",
		priceCents: 14900,
	},
];

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
	{
		id: "pro",
		stripePriceId: "price_1SyNPBBEqMb6zoEN3lgerGZG",
		price: "29",
		limits: {
			maxAnalyses: -1,
			maxFilesPerAnalysis: -1,
			canExportPdf: true,
		},
	},
];

export function getFreePlan(language: AppLanguage): LocalizedFreePlan {
	const copy = getWebCopy(language).settings.pricing;

	return {
		...FREE_PLAN,
		title: copy.plans.free.title,
		subtitle: copy.plans.free.subtitle,
		unit: copy.plans.free.unit,
		features: copy.plans.free.features.map((feature) =>
			feature.replace("{videoProjectCreditCost}", String(VIDEO_PROJECT_CREDIT_COST)),
		),
	};
}

export function getCreditPacks(language: AppLanguage): LocalizedCreditPack[] {
	const packItems = getWebCopy(language).settings.pricing.packs.items;

	return CREDIT_PACKS.map((pack) => ({
		...pack,
		title: packItems[pack.id as keyof typeof packItems].title,
		description: packItems[pack.id as keyof typeof packItems].description,
	}));
}

export function getSubscriptionPlans(
	language: AppLanguage,
): LocalizedSubscriptionPlan[] {
	const plans = getWebCopy(language).settings.pricing.plans.subscription;

	return SUBSCRIPTION_PLANS.map((plan) => ({
		...plan,
		title: plans[plan.id as keyof typeof plans].title,
		subtitle: plans[plan.id as keyof typeof plans].subtitle,
		unit: plans[plan.id as keyof typeof plans].unit,
		features: [...plans[plan.id as keyof typeof plans].features],
	}));
}
