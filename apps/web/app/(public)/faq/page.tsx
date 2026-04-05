"use client";

import { APP_CONFIG, FREE_PLAN, SUBSCRIPTION_PLANS } from "@framly/shared";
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

const proPlan = SUBSCRIPTION_PLANS[0];

const faqCategories = [
	{
		id: "getting-started",
		title: "Démarrage",
		questions: [
			{
				id: "what-is-framly",
				question: "Que fait Framly exactement ?",
				answer:
					"Framly transforme une idée en vidéo courte. Vous décrivez le concept, choisissez un style, puis le studio prépare les scènes, la voix off, les prompts visuels, les clips et l'assemblage final.",
			},
			{
				id: "first-video",
				question: "Comment créer ma première vidéo ?",
				answer:
					"Depuis le studio, saisissez votre prompt, choisissez un template et le nombre de scènes, puis lancez la préparation. Vous pouvez ensuite relire les scènes, ajuster certains éléments et démarrer la génération multimédia avant l'assemblage final.",
			},
			{
				id: "scene-count",
				question: "Combien de scènes peut contenir une vidéo ?",
				answer:
					"Le workflow marketing actuel de Framly est pensé pour des vidéos courtes composées d'environ 3 à 7 scènes, afin de garder un rythme adapté aux formats verticaux et aux contenus reels ou shorts.",
			},
			{
				id: "need-skills",
				question: "Faut-il savoir monter une vidéo pour utiliser Framly ?",
				answer:
					"Non. Framly est justement conçu pour prendre en charge la structure, la voix, les visuels et l'assemblage. Vous gardez la main sur le brief et la validation des scènes, sans devoir repartir de zéro dans un logiciel de montage.",
			},
		],
	},
	{
		id: "workflow",
		title: "Workflow vidéo",
		questions: [
			{
				id: "workflow-steps",
				question: "Quelles sont les étapes de génération ?",
				answer:
					"Le studio suit un pipeline simple: prompt, préparation des scènes, génération de la voix off, génération des images, création des clips vidéo, puis assemblage final. Vous pouvez suivre l'avancement scène par scène.",
			},
			{
				id: "edit-scenes",
				question: "Puis-je relire ou ajuster les scènes avant la production ?",
				answer:
					"Oui. Framly est pensé pour laisser une étape de revue avant la génération complète. Vous pouvez vérifier la structure, les intentions de scènes et les textes avant de lancer toute la chaîne multimédia.",
			},
			{
				id: "voiceover",
				question: "La voix off est-elle générée automatiquement ?",
				answer:
					"Oui. La voix off fait partie du workflow natif du studio. Elle est préparée scène par scène pour rester cohérente avec le rythme, la structure et le message de votre vidéo.",
			},
			{
				id: "final-render",
				question: "Framly produit-il la vidéo finale ou seulement des assets ?",
				answer:
					"Framly va jusqu'au rendu final. Le studio ne s'arrête pas aux scripts ou aux images: il enchaîne audio, images, clips et assemblage pour livrer une vidéo courte exploitable.",
			},
		],
	},
	{
		id: "styles",
		title: "Styles et rendu",
		questions: [
			{
				id: "templates",
				question: "Quels styles ou templates sont disponibles ?",
				answer:
					"Les offres actuelles mettent en avant plusieurs directions comme éducatif, cinéma et anime. Le choix du template sert à guider le ton visuel et narratif de la vidéo dès la préparation des scènes.",
			},
			{
				id: "character",
				question: "Puis-je partir d'un personnage ou d'un univers précis ?",
				answer:
					"Oui, le brief peut inclure un personnage, une ambiance ou un angle narratif. Plus votre prompt est clair sur le ton, le sujet et le rendu attendu, plus la structure initiale sera exploitable.",
			},
			{
				id: "platforms",
				question: "Le produit est-il pensé pour les formats verticaux ?",
				answer:
					"Oui. La promesse marketing actuelle de Framly est centrée sur la vidéo courte et la génération de contenus adaptés aux usages reels, shorts et formats mobiles.",
			},
		],
	},
	{
		id: "plans",
		title: "Offres et limites",
		questions: [
			{
				id: "free-plan",
				question: "Que comprend l'offre gratuite ?",
				answer: `${FREE_PLAN.title} vous permet de découvrir le studio avec ${FREE_PLAN.features[0]?.toLowerCase() || "3 générations offertes"}, sans carte bancaire. Vous pouvez tester la création de vidéos à partir d'un prompt et parcourir le workflow complet.`,
			},
			{
				id: "pro-plan",
				question: "À quoi sert l'offre Pro ?",
				answer: `${proPlan?.title || "Pro"} (${proPlan?.price}EUR${proPlan?.unit || ""}) est pensé pour un usage régulier du studio, avec des générations illimitées, un workflow vidéo complet et un accès continu à l'outil.`,
			},
			{
				id: "upgrade",
				question: "Puis-je changer d'offre plus tard ?",
				answer:
					"Oui. Vous pouvez commencer avec l'offre gratuite pour tester le produit, puis passer sur l'offre Pro quand vous voulez produire plus régulièrement et sans limite de générations.",
			},
			{
				id: "cancel",
				question: "Puis-je arrêter mon abonnement Pro à tout moment ?",
				answer:
					"Oui. La communication actuelle de Framly indique une offre sans engagement de durée, gérable depuis votre espace client.",
			},
		],
	},
	{
		id: "account",
		title: "Compte et support",
		questions: [
			{
				id: "project-privacy",
				question: "Mes prompts et mes générations sont-ils confidentiels ?",
				answer:
					"Oui. Les générations sont utilisées pour produire vos vidéos dans votre espace et ne sont pas exposées publiquement par défaut. Si vous avez une exigence particulière de confidentialité, vous pouvez nous écrire directement.",
			},
			{
				id: "email-change",
				question: "Comment contacter l'équipe Framly ?",
				answer: `Vous pouvez écrire à ${APP_CONFIG.SUPPORT_EMAIL}. La page contact du site est aussi la bonne entrée si vous avez une question produit, compte, facturation ou workflow.`,
			},
			{
				id: "billing-help",
				question: "Je rencontre un souci d'abonnement ou de paiement, que faire ?",
				answer:
					"Le plus simple est de passer par la page contact ou par le support pour toute question sur l'accès Stripe, votre offre ou vos générations. L'équipe peut vous réorienter rapidement selon le type de problème.",
			},
		],
	},
];

export default function FAQPage() {
	const [searchQuery, setSearchQuery] = useState("");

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
		<div className="space-y-12">
			<div className="text-center space-y-4">
				<Typography variant="h1">Questions fréquentes</Typography>
				<Typography variant="p" color="muted" className="max-w-2xl mx-auto">
					Tout ce qu'il faut savoir sur le studio vidéo IA Framly, de la
					préparation des scènes jusqu'au rendu final.
				</Typography>
			</div>

			<SearchInput
				placeholder="Recherchez une question..."
				value={searchQuery}
				onChange={(e) => setSearchQuery(e.target.value)}
				onClear={() => setSearchQuery("")}
			/>

			{hasResults ? (
				<div className="space-y-8">
					{filteredCategories.map((category) => (
						<div key={category.id} className="space-y-4">
							<div className="flex items-center gap-3">
								<Typography variant="h2">{category.title}</Typography>
								<Typography
									variant="sm"
									color="muted"
									className="ml-auto font-medium"
								>
									{category.questions.length} question
									{category.questions.length > 1 ? "s" : ""}
								</Typography>
							</div>

							<Card>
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
					title={<>Aucun resultat pour "{searchQuery}"</>}
					description={
						<>
							Essayez une autre recherche ou{" "}
							<Link
								href="/contact"
								className="text-primary hover:underline font-medium"
							>
								contactez-nous
							</Link>
							.
						</>
					}
					icon={SearchX}
				/>
			)}

			<Alert variant="primary">
				<div className="text-center space-y-4">
					<Typography variant="h3" color="primary">
						Vous ne trouvez pas votre reponse ?
					</Typography>
					<Typography variant="p">
						Nous pouvons vous aider sur le produit, votre compte ou votre
						abonnement.
					</Typography>
					<Link href="/contact">
						<Button>Contacter l'equipe</Button>
					</Link>
				</div>
			</Alert>
		</div>
	);
}
