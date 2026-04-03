"use client";

import { APP_CONFIG, SUBSCRIPTION_PLANS } from "@framly/shared";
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

const faqCategories = [
	{
		id: "getting-started",
		title: "Démarrer",
		questions: [
			{
				id: "create-project",
				question: "Je viens de créer un projet, comment ça marche ?",
				answer:
					"Après création du projet, vous accédez au chat IA. Deux chemins s'offrent à vous : Simulation (pour estimer un budget à partir de photos ou d'une description) ou Analyse (pour auditer des devis reçus d'artisans). Choisissez l'option qui correspond à votre besoin, envoyez vos fichiers, puis confirmez votre localisation pour lancer l'analyse.",
			},
			{
				id: "simulation-vs-analyze",
				question: "Quelle est la différence entre 'Simulation' et 'Analyse' ?",
				answer:
					"Simulation : Vous décrivez votre projet ou envoyez des photos et l'IA estime un budget probable basé sur les tarifs du marché dans votre région. Analyse : Vous uploadez des devis reçus d'artisans et l'IA les audite pour vérifier les prix, les mentions légales, l'assurance décennale, et les compare automatiquement entre eux.",
			},
			{
				id: "wrong-choice",
				question:
					"Je me suis trompé de choix (Simulation vs Analyse), que faire ?",
				answer:
					"Si vous êtes encore en phase de collecte d'informations, vous pouvez supprimer vos messages et recommencer. Sinon, créez simplement un nouveau projet avec le bon choix — c'est la solution la plus rapide. Vos projets précédents restent accessibles dans votre dashboard. Notez que vous pouvez aussi lancer une estimation après avoir analysé des devis, les deux ne sont pas exclusifs.",
			},
			{
				id: "why-slow",
				question: "Pourquoi l'analyse prend 20-30 secondes ?",
				answer:
					"Framly effectue plusieurs vérifications en parallèle : interrogation du registre SIRET pour vérifier l'existence légale de l'entreprise, consultation du BODACC pour détecter d'éventuelles procédures en cours, vérification des certifications RGE via DataGouv, puis analyse technique complète du devis. Ce temps est nécessaire pour vous garantir un audit sérieux et fiable.",
			},
		],
	},
	{
		id: "analysis",
		title: "Analyses & Estimations",
		questions: [
			{
				id: "reliability",
				question: "L'estimation est-elle fiable ?",
				answer:
					"L'estimation est un outil d'aide à la décision, pas un devis définitif. Elle est basée sur les tarifs du marché dans votre région et vous donne une fourchette basse et haute réaliste. Elle vous permet de savoir si les devis que vous recevrez sont dans la norme, mais une visite sur site par un artisan reste indispensable pour un chiffrage précis.",
			},
			{
				id: "score",
				question: "Que représente le score /100 sur un devis analysé ?",
				answer:
					"Le score /100 est un indicateur global de fiabilité du devis. Il prend en compte la conformité légale (mentions obligatoires, SIRET, assurance décennale), la cohérence des prix par rapport au marché, et la qualité technique des postes. Un score en dessous de 60 signale des points d'attention importants à vérifier avant de signer.",
			},
			{
				id: "comparison",
				question: "La comparaison entre devis est-elle gratuite ?",
				answer:
					"La comparaison est automatique et incluse dans vos analyses — elle ne consomme pas d'analyse supplémentaire. Dès que vous analysez plusieurs devis dans un même projet, Framly génère automatiquement un comparatif. Elle nécessite simplement d'avoir le quota disponible pour analyser chaque devis individuellement.",
			},
			{
				id: "rge-missing",
				question: "Pourquoi certains artisans n'ont pas de certification RGE ?",
				answer:
					"La certification RGE (Reconnu Garant de l'Environnement) est obligatoire uniquement pour les travaux éligibles aux aides de l'État (isolation, chauffage, menuiseries énergétiques...). Si votre artisan n'est pas RGE pour ce type de travaux, vous ne pourrez pas bénéficier de MaPrimeRénov' ou des CEE. Framly vous signale ce point dès qu'il est pertinent pour votre projet.",
			},
		],
	},
	{
		id: "documents",
		title: "Documents & Gestion",
		questions: [
			{
				id: "file-limits",
				question: "Combien de fichiers je peux uploader par projet ?",
				answer: `Plan Gratuit : 3 analyses offertes, jusqu'à 10 fichiers par analyse. Plan Pro : Illimité. Chaque fichier est limité à 10 MB. Formats acceptés : PDF, JPEG et PNG.`,
			},
			{
				id: "modify-files",
				question: "Je peux modifier ou supprimer un document après upload ?",
				answer:
					"Oui, dans l'onglet 'Documents', vous pouvez supprimer individuellement les fichiers dont vous n'avez plus besoin. Une fois supprimés, ils ne peuvent pas être récupérés.",
			},
			{
				id: "archived-projects",
				question: "Qu'est-ce qu'un projet 'archivé' ? Je peux le réactiver ?",
				answer:
					"Les projets archivés sont masqués de votre liste principale mais restent accessibles dans l'onglet 'Archives' du dashboard. Vous pouvez les réactiver à tout moment sans perdre vos données.",
			},
			{
				id: "delete-project",
				question: "Comment supprimer un projet que je ne veux plus ?",
				answer:
					"Vous pouvez archiver un projet pour le masquer de votre liste principale, ou le supprimer définitivement depuis l'onglet 'Archives'. Attention : la suppression est irréversible et entraîne la perte de tous les fichiers et analyses associés.",
			},
		],
	},
	{
		id: "limits-plans",
		title: "Limites & Plans",
		questions: [
			{
				id: "free-limit",
				question: "J'ai utilisé mes 3 analyses gratuites, que faire ?",
				answer: `Passez au plan ${SUBSCRIPTION_PLANS[0]?.title || "Pro"} pour des analyses illimitées. Vos projets et données existants sont conservés après le passage au Pro.`,
			},
			{
				id: "plan-difference",
				question: "Quelle est la différence entre Plan Gratuit et Pro ?",
				answer: `Plan Gratuit : 3 analyses offertes, accès complet à toutes les fonctionnalités. Plan Pro (${SUBSCRIPTION_PLANS[0]?.price}€${SUBSCRIPTION_PLANS[0]?.unit}) : Analyses illimitées, support prioritaire. Aucune fonctionnalité IA n'est bridée sur le plan gratuit.`,
			},
			{
				id: "change-plan",
				question: "Je peux changer de plan à tout moment ?",
				answer:
					"Oui, vous pouvez passer du Gratuit au Pro à tout moment. Votre abonnement se renouvelle chaque mois. Vous pouvez vous désabonner à tout moment depuis votre espace Facturation sans frais supplémentaires.",
			},
		],
	},
	{
		id: "account-security",
		title: "Compte & Sécurité",
		questions: [
			{
				id: "change-email",
				question: "Je peux changer mon email ?",
				answer: `Pour le moment, le changement d'email n'est pas disponible directement depuis l'application. Contactez-nous à ${APP_CONFIG.SUPPORT_EMAIL} si vous avez besoin de modifier votre adresse email.`,
			},
			{
				id: "delete-account",
				question: "Si je supprime mon compte, qu'advient-il de mes projets ?",
				answer:
					"La suppression du compte entraîne la suppression définitive de tous vos projets, documents et analyses. Cette action est irréversible. Nous vous recommandons de télécharger vos rapports PDF avant suppression si vous souhaitez les conserver.",
			},
			{
				id: "data-security",
				question: "Mes analyses sont-elles sécurisées ? Qui peut les voir ?",
				answer:
					"Oui, vos données sont chiffrées et sécurisées. Seul vous avez accès à vos projets et analyses. Nous ne revendons jamais vos données personnelles. Les analyses peuvent être utilisées de façon anonymisée pour améliorer nos modèles.",
			},
			{
				id: "reset-password",
				question: "Comment réinitialiser mon mot de passe ?",
				answer:
					"Sur la page de connexion, cliquez sur 'Mot de passe oublié'. Un email de réinitialisation sera envoyé à votre adresse. Cliquez sur le lien et définissez un nouveau mot de passe. L'email peut prendre quelques minutes à arriver.",
			},
		],
	},
	{
		id: "technical",
		title: "Questions Techniques",
		questions: [
			{
				id: "localization-confirm",
				question:
					"Pourquoi je dois confirmer ma localisation avant l'analyse ?",
				answer:
					"La localisation permet d'ajuster les estimations aux tarifs régionaux. Les prix des travaux varient significativement selon la région — un maçon en Île-de-France ne facture pas au même tarif qu'en province. Vous pouvez corriger votre code postal avant de lancer l'analyse.",
			},
			{
				id: "file-format",
				question: "Quels formats de fichiers acceptez-vous ?",
				answer:
					"Nous acceptons les images (JPEG, PNG) et les PDF. Les images doivent être claires et bien éclairées pour que l'IA puisse les analyser correctement. Les fichiers sont limités à 10 MB chacun. Pour les devis en PDF scannés, une bonne résolution est recommandée.",
			},
			{
				id: "works-covered",
				question: "Quels types de travaux sont couverts ?",
				answer:
					"Framly est spécialisé dans le secteur du Bâtiment et couvre 27 types de travaux : rénovation intérieure, salle de bain, cuisine, toiture, façade, isolation, menuiseries, gros œuvre, plomberie, électricité, chauffage, climatisation, charpente, et bien d'autres. Les devis hors secteur bâtiment ne sont pas pris en charge.",
			},
		],
	},
	{
		id: "billing-support",
		title: "Facturation & Support",
		questions: [
			{
				id: "download-invoices",
				question: "Où puis-je télécharger mes factures ?",
				answer:
					"Dans votre espace utilisateur, allez dans la section Abonnement. Vous y trouverez un lien vers le portail Stripe où vous pouvez télécharger toutes vos factures et gérer votre moyen de paiement.",
			},
			{
				id: "contact-support",
				question: "Comment contacter le support ?",
				answer: `Vous pouvez nous écrire à ${APP_CONFIG.SUPPORT_EMAIL} ou utiliser le formulaire de contact disponible sur le site. Nous répondons en 24-48h ouvrés. Pour les urgences, mettez "URGENT" en objet de votre email.`,
			},
		],
	},
	...(APP_CONFIG.IS_BETA
		? [
				{
					id: "beta-status",
					title: "À propos",
					questions: [
						{
							id: "who",
							question: "Qui est derrière Framly ?",
							answer:
								"Framly est un projet français indépendant, conçu pour aider les propriétaires à mieux comprendre et négocier leurs devis de travaux. L'outil est développé par une équipe passionnée par le secteur du bâtiment et les nouvelles technologies. Vous pouvez nous contacter directement à l'adresse de support.",
						},
						{
							id: "is-beta",
							question: "Framly est-il en version stable ?",
							answer:
								"Non, Framly est actuellement en phase bêta. Les fonctionnalités, les tarifs et l'interface peuvent évoluer à tout moment. Nous travaillons continuellement à améliorer la précision des estimations et la qualité des analyses.",
						},
						{
							id: "data-loss",
							question: "Mes données peuvent-elles être supprimées ?",
							answer:
								"En phase bêta, vos données peuvent être affectées lors de mises à jour majeures ou de changements d'infrastructure. Nous vous recommandons de télécharger régulièrement vos rapports PDF si vous souhaitez les conserver à long terme.",
						},
					],
				},
			]
		: []),
];

export default function FAQPage() {
	const [searchQuery, setSearchQuery] = useState("");

	const filteredCategories = faqCategories
		.filter(Boolean)
		.map((cat) => ({
			...cat,
			questions: cat.questions.filter(
				(q) =>
					q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
					q.answer.toLowerCase().includes(searchQuery.toLowerCase()),
			),
		}))
		.filter((cat) => cat.questions.length > 0);

	const hasResults = filteredCategories.length > 0;

	return (
		<div className="space-y-12">
			{/* Header */}
			<div className="text-center space-y-4">
				<Typography variant="h1">Questions Fréquentes</Typography>
				<Typography variant="p" color="muted">
					Trouvez les réponses à vos questions sur Framly.
				</Typography>
			</div>

			{/* Search Bar */}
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
							{/* Category Header */}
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

							{/* Accordion */}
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
											<AccordionContent className="px-6 pb-4 ">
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
					title={<>Aucun résultat pour "{searchQuery}"</>}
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

			{/* CTA Section */}
			<Alert variant="primary">
				<div className="text-center space-y-4">
					<Typography variant="h3" color="primary">
						Vous n'avez pas trouvé votre réponse ?
					</Typography>
					<Typography variant="p">
						Notre équipe est là pour vous aider.
					</Typography>
					<Link href="/contact">
						<Button>Contactez-nous</Button>
					</Link>
				</div>
			</Alert>
		</div>
	);
}
