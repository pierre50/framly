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
		title: "Demarrage",
		questions: [
			{
				id: "what-is-framly",
				question: "Que fait Framly exactement ?",
				answer:
					"Framly transforme une idee en video courte. Vous decrivez le concept, choisissez un style, puis le studio prepare les scenes, la voix off, les prompts visuels, les clips et l'assemblage final.",
			},
			{
				id: "first-video",
				question: "Comment creer ma premiere video ?",
				answer:
					"Depuis le studio, saisissez votre prompt, choisissez un template et le nombre de scenes, puis lancez la preparation. Vous pouvez ensuite relire les scenes, ajuster certains elements et demarrer la generation multimedia avant l'assemblage final.",
			},
			{
				id: "scene-count",
				question: "Combien de scenes peut contenir une video ?",
				answer:
					"Le workflow marketing actuel de Framly est pense pour des videos courtes composees d'environ 3 a 7 scenes, afin de garder un rythme adapte aux formats verticaux et aux contenus reels ou shorts.",
			},
			{
				id: "need-skills",
				question: "Faut-il savoir monter une video pour utiliser Framly ?",
				answer:
					"Non. Framly est justement concu pour prendre en charge la structure, la voix, les visuels et l'assemblage. Vous gardez la main sur le brief et la validation des scenes, sans devoir repartir de zero dans un logiciel de montage.",
			},
		],
	},
	{
		id: "workflow",
		title: "Workflow video",
		questions: [
			{
				id: "workflow-steps",
				question: "Quelles sont les etapes de generation ?",
				answer:
					"Le studio suit un pipeline simple: prompt, preparation des scenes, generation de la voix off, generation des images, creation des clips video, puis assemblage final. Vous pouvez suivre l'avancement scene par scene.",
			},
			{
				id: "edit-scenes",
				question: "Puis-je relire ou ajuster les scenes avant la production ?",
				answer:
					"Oui. Framly est pense pour laisser une etape de revue avant la generation complete. Vous pouvez verifier la structure, les intentions de scenes et les textes avant de lancer toute la chaine multimedia.",
			},
			{
				id: "voiceover",
				question: "La voix off est-elle generee automatiquement ?",
				answer:
					"Oui. La voix off fait partie du workflow natif du studio. Elle est preparee scene par scene pour rester coherente avec le rythme, la structure et le message de votre video.",
			},
			{
				id: "final-render",
				question: "Framly produit-il la video finale ou seulement des assets ?",
				answer:
					"Framly va jusqu'au rendu final. Le studio ne s'arrete pas aux scripts ou aux images: il enchaine audio, images, clips et assemblage pour livrer une video courte exploitable.",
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
					"Les offres actuelles mettent en avant plusieurs directions comme educatif, cinema et anime. Le choix du template sert a guider le ton visuel et narratif de la video des la preparation des scenes.",
			},
			{
				id: "character",
				question: "Puis-je partir d'un personnage ou d'un univers precis ?",
				answer:
					"Oui, le brief peut inclure un personnage, une ambiance ou un angle narratif. Plus votre prompt est clair sur le ton, le sujet et le rendu attendu, plus la structure initiale sera exploitable.",
			},
			{
				id: "platforms",
				question: "Le produit est-il pense pour les formats verticaux ?",
				answer:
					"Oui. La promesse marketing actuelle de Framly est centree sur la video courte et la generation de contenus adaptes aux usages reels, shorts et formats mobiles.",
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
				answer: `${FREE_PLAN.title} vous permet de decouvrir le studio avec ${FREE_PLAN.features[0]?.toLowerCase() || "3 generations offertes"}, sans carte bancaire. Vous pouvez tester la creation de videos a partir d'un prompt et parcourir le workflow complet.`,
			},
			{
				id: "pro-plan",
				question: "A quoi sert l'offre Pro ?",
				answer: `${proPlan?.title || "Pro"} (${proPlan?.price}EUR${proPlan?.unit || ""}) est pense pour un usage regulier du studio, avec des generations illimitees, un workflow video complet et un acces continu a l'outil.`,
			},
			{
				id: "upgrade",
				question: "Puis-je changer d'offre plus tard ?",
				answer:
					"Oui. Vous pouvez commencer avec l'offre gratuite pour tester le produit, puis passer sur l'offre Pro quand vous voulez produire plus regulierement et sans limite de generations.",
			},
			{
				id: "cancel",
				question: "Puis-je arreter mon abonnement Pro a tout moment ?",
				answer:
					"Oui. La communication actuelle de Framly indique une offre sans engagement de duree, gerable depuis votre espace client.",
			},
		],
	},
	{
		id: "account",
		title: "Compte et support",
		questions: [
			{
				id: "project-privacy",
				question: "Mes prompts et mes generations sont-ils confidentiels ?",
				answer:
					"Oui. Les generations sont utilisees pour produire vos videos dans votre espace et ne sont pas exposees publiquement par defaut. Si vous avez une exigence particuliere de confidentialite, vous pouvez nous ecrire directement.",
			},
			{
				id: "email-change",
				question: "Comment contacter l'equipe Framly ?",
				answer: `Vous pouvez ecrire a ${APP_CONFIG.SUPPORT_EMAIL}. La page contact du site est aussi la bonne entree si vous avez une question produit, compte, facturation ou workflow.`,
			},
			{
				id: "billing-help",
				question: "Je rencontre un souci d'abonnement ou de paiement, que faire ?",
				answer:
					"Le plus simple est de passer par la page contact ou par le support pour toute question sur l'acces Stripe, votre offre ou vos generations. L'equipe peut vous reorienter rapidement selon le type de probleme.",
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
				<Typography variant="h1">Questions frequentes</Typography>
				<Typography variant="p" color="muted" className="max-w-2xl mx-auto">
					Tout ce qu'il faut savoir sur le studio video IA Framly, de la
					preparation des scenes jusqu'au rendu final.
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
