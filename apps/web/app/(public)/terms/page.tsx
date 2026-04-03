import { FREE_PLAN, SUBSCRIPTION_PLANS } from "@framly/shared";
import { AlertTriangle, CreditCard, Zap } from "lucide-react";
import type { Metadata } from "next";
import { SubscriptionPlanCard } from "@/components/pricing/SubscriptionPlanCard";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";

export const metadata: Metadata = {
	title: "Conditions générales | Framly",
	alternates: {
		canonical: "https://www.framly.fr/terms",
	},
};

export default function TermsPage() {
	const proPlan = SUBSCRIPTION_PLANS[0];

	const lastUpdate = "13 mars 2026";

	return (
		<div className="space-y-12">
			<div className="text-center space-y-4">
				<Typography variant="h1">Conditions Générales</Typography>
				<Typography variant="p" color="muted">
					Dernière mise à jour : {lastUpdate}
				</Typography>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<Zap className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Service
							</Typography>
							<Typography variant="p" color="muted">
								Analyse IA informative.
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<CreditCard className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Paiement
							</Typography>
							<Typography variant="p" color="muted">
								Sécurisé via Stripe.
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<AlertTriangle className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Responsabilité
							</Typography>
							<Typography variant="p" color="muted">
								L'utilisateur décide seul.
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="space-y-8">
				<section className="space-y-4">
					<Typography variant="h2">1. Objet du service</Typography>
					<Typography variant="p">
						Framly fournit un outil d'analyse de devis et d'estimation de
						budget travaux basé sur l'IA. Les résultats sont informatifs et ne
						remplacent pas une expertise juridique ou professionnelle.
					</Typography>
					<Typography variant="p">
						L'utilisateur reste seul responsable de ses décisions basées sur les
						analyses fournies.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">2. Plans et Limites</Typography>
					<div className="p-6 space-y-6">
						<SubscriptionPlanCard
							title={FREE_PLAN.title}
							subtitle={FREE_PLAN.subtitle}
							price={FREE_PLAN.price}
							unit={FREE_PLAN.unit}
							features={FREE_PLAN.features}
							buttonText="Commencer gratuitement"
							buttonVariant="primary"
						/>

						{SUBSCRIPTION_PLANS.length > 0 &&
							SUBSCRIPTION_PLANS.map((plan) => (
								<SubscriptionPlanCard
									key={plan.id}
									{...plan}
									buttonText={`Passer à ${plan.title}`}
									buttonVariant="outline"
								/>
							))}
					</div>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">3. Gestion des Projets</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Le compteur d'analyses s'applique aux simulations et analyses de devis, quelle que soit l'archive ou non du projet.",
							"Vous pouvez réactiver un projet archivé à tout moment.",
							"La suppression d'un projet est définitive. Les données ne pourront pas être récupérées.",
							...(proPlan
								? [
										`Pour le plan ${proPlan.title}, les analyses sont illimitées et aucun compteur ne s'applique.`,
									]
								: []),
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">4. Facturation</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							...(proPlan
								? [
										`L'abonnement ${proPlan.title} se renouvelle automatiquement chaque mois au tarif de ${proPlan.price}€.`,
									]
								: []),
							"Vous pouvez vous désabonner à tout moment depuis votre espace utilisateur.",
							`Aucune facture n'est émise pour le plan ${FREE_PLAN.title.toLowerCase()}.`,
							"Tous les paiements sont traités par Stripe, notre partenaire de paiement de confiance.",
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">5. Données et Confidentialité</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Vos données sont chiffrées et sécurisées.",
							"Nous respectons le RGPD et la confidentialité de vos données.",
							"Vous pouvez demander l'accès, la correction ou la suppression de vos données à tout moment.",
							"Les données des analyses peuvent être utilisées de manière anonymisée pour améliorer nos services.",
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">6. Limitation de Responsabilité</Typography>
					<Typography variant="p">
						Framly fournit les analyses à titre informatif. Les résultats ne
						constituent pas :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Un conseil juridique ou comptable",
							"Une expertise professionnelle",
							"Une garantie de conformité",
						]}
					/>
					<Typography variant="p" className="mt-3">
						L'utilisateur est seul responsable de ses décisions et de
						l'utilisation qu'il fait des résultats. Framly décline toute
						responsabilité en cas de préjudice ou perte financière.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">7. Modifications des CGU</Typography>
					<Typography variant="p">
						Nous nous réservons le droit de modifier ces conditions à tout
						moment. Les modifications seront notifiées via email aux
						utilisateurs concernés.
					</Typography>
				</section>
			</div>
		</div>
	);
}
