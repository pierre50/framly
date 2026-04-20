"use client";

import {
	APP_CONFIG,
	getCreditPacks,
	getFreePlan,
	getSubscriptionPlans,
	VIDEO_PROJECT_CREDIT_COST,
} from "@framly/shared";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/Accordion";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchInput } from "@/components/ui/SearchInput";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingFrame } from "@/components/marketing/MarketingFrame";
import { MarketingPublicPageShell } from "@/components/marketing/MarketingPublicPageShell";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";

export default function FAQPage() {
	const { copy, language } = useLanguage();
	const [searchQuery, setSearchQuery] = useState("");
	const freePlan = getFreePlan(language);
	const subscriptionPlans = getSubscriptionPlans(language);
	const creditPacks = getCreditPacks(language);
	const proPlan = subscriptionPlans[0];
	const creatorPack =
		creditPacks.find((pack) => pack.highlight) ?? creditPacks[0];
	const faqCategories = copy.public.faq.categories.map((category) => ({
		...category,
		questions: category.questions.map((question) => {
			if (question.id === "free-plan") {
				return {
					...question,
					answer:
						language === "en"
							? `${freePlan.title} lets you discover the studio with ${freePlan.includedCredits} starting credits, which equals 1 test video, with no credit card required.`
							: `${freePlan.title} vous permet de decouvrir le studio avec ${freePlan.includedCredits} credits inclus, soit 1 video test, sans carte bancaire.`,
				};
			}

			if (question.id === "pro-plan") {
				return {
					...question,
					answer:
						language === "en"
							? `${proPlan?.title || "Pro"} (${proPlan?.price}EUR${proPlan?.unit || ""}) is mainly for teams needing support and account management. For most users, the main path is credit packs such as ${creatorPack?.title || "Creator"}: ${creatorPack?.credits} credits, or about ${Math.floor((creatorPack?.credits ?? 0) / VIDEO_PROJECT_CREDIT_COST)} videos.`
							: `${proPlan?.title || "Pro"} (${proPlan?.price}EUR${proPlan?.unit || ""}) sert surtout aux equipes qui ont besoin de support et de suivi. Pour la plupart des usages, le parcours principal reste l'achat de packs comme ${creatorPack?.title || "Creator"}: ${creatorPack?.credits} credits, soit environ ${Math.floor((creatorPack?.credits ?? 0) / VIDEO_PROJECT_CREDIT_COST)} videos.`,
				};
			}

			if (question.id === "email-change") {
				return {
					...question,
					answer:
						language === "en"
							? `You can write to ${APP_CONFIG.SUPPORT_EMAIL}. The contact page is also the right entry point if you have a product, account, billing, or workflow question.`
							: `Vous pouvez ecrire a ${APP_CONFIG.SUPPORT_EMAIL}. La page contact du site est aussi la bonne entree si vous avez une question produit, compte, facturation ou workflow.`,
				};
			}

			return question;
		}),
	}));

	const filteredCategories = faqCategories
		.map((category) => ({
			...category,
			questions: category.questions.filter(
				(item) =>
					item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
					item.answer.toLowerCase().includes(searchQuery.toLowerCase()),
			),
		}))
		.filter((category) => category.questions.length > 0);

	const hasResults = filteredCategories.length > 0;

	return (
		<MarketingPublicPageShell
			title={copy.public.faq.title}
			description={copy.public.faq.description}
			containerSize="7xl"
			className="pb-12 md:pb-16"
		>
			<SearchInput
				placeholder={copy.public.faq.searchPlaceholder}
				value={searchQuery}
				onChange={(e) => setSearchQuery(e.target.value)}
				onClear={() => setSearchQuery("")}
			/>

			{hasResults ? (
				<div className="space-y-8">
					{filteredCategories.map((category) => (
						<div key={category.id} className="space-y-4">
							<div className="flex items-center gap-3">
								<MarketingTypography variant="cardTitle" className="text-[1.6rem]">
									{category.title}
								</MarketingTypography>
								<MarketingTypography
									variant="overline"
									color="white"
									className="ml-auto text-white/42"
								>
									{category.questions.length}{" "}
									{language === "en"
										? `question${category.questions.length > 1 ? "s" : ""}`
										: `question${category.questions.length > 1 ? "s" : ""}`}
								</MarketingTypography>
							</div>

							<Card className="marketing-card-soft overflow-hidden border-border/80 bg-transparent">
								<Accordion type="single" collapsible>
									{category.questions.map((question, index) => (
										<AccordionItem
											key={question.id}
											value={question.id}
											className={
												index !== category.questions.length - 1
													? "border-b"
													: ""
											}
										>
											<AccordionTrigger className="px-6 py-4">
												<Typography variant="p" bold>
													{question.question}
												</Typography>
											</AccordionTrigger>
											<AccordionContent className="px-6 pb-4">
												<Typography variant="p">{question.answer}</Typography>
											</AccordionContent>
										</AccordionItem>
									))}
								</Accordion>
							</Card>
						</div>
					))}
				</div>
			) : (
				<EmptyState
					title={
						<>
							{copy.public.faq.noResultPrefix} &quot;{searchQuery}&quot;
						</>
					}
					description={
						<>
							{copy.public.faq.tryAnotherSearch}{" "}
							<Link
								href="/contact"
								className="text-primary hover:underline font-medium"
							>
								{copy.public.faq.contactUs}
							</Link>
							.
						</>
					}
					icon={SearchX}
				/>
			)}

			<MarketingFrame variant="ghost" className="p-6 sm:p-8">
				<Alert variant="primary">
					<div className="text-center space-y-4">
						<Typography variant="h3" color="primary">
						{copy.public.faq.alertTitle}
						</Typography>
						<Typography variant="p">
						{copy.public.faq.alertDescription}
						</Typography>
						<Link href="/contact">
							<Button>{copy.public.faq.alertCta}</Button>
						</Link>
					</div>
				</Alert>
			</MarketingFrame>
		</MarketingPublicPageShell>
	);
}
