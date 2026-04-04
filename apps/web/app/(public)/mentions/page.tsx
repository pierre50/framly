import { APP_CONFIG } from "@framly/shared";
import { Globe, Mail, User } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";

export const metadata: Metadata = {
	title: "Mentions légales | Framly",
	alternates: {
		canonical: "https://www.framly.fr/mentions",
	},
};

export default function MentionsLegalesPage() {
	const lastUpdate = "13 mars 2026";

	const providers = [
		{
			label: "Frontend",
			value: "Vercel Inc, 340 S Lemon Ave, Walnut, CA 91789, USA",
		},
		{
			label: "Backend & Données",
			value: "Supabase (PostgREST), Dublin, Irlande",
		},
		{
			label: "Paiements",
			value: "Stripe Inc, San Francisco, USA",
		},
		{
			label: "Emails",
			value: "Resend, San Francisco, USA",
		},
		{
			label: "Analyse IA",
			value: "OpenAI, San Francisco, USA",
		},
	];

	return (
		<div className="space-y-12">
			{/* Header */}
			<div className="text-center space-y-4">
				<Typography variant="h1">Mentions Légales</Typography>
				<Typography variant="p" color="muted">
					Dernière mise à jour : {lastUpdate}
				</Typography>
			</div>
			{/* Main Pillars */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<User className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Éditeur
							</Typography>
							<Typography variant="p" color="muted">
								Pierre Nicolas, particulier.
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<Globe className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Hébergement
							</Typography>
							<Typography variant="p" color="muted">
								Vercel Inc (Frontend).
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<Mail className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Contact
							</Typography>
							<Typography variant="p" color="muted">
								{APP_CONFIG.SUPPORT_EMAIL}
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>
			{/* Content Sections */}
			<div className="space-y-8">
				{/* Section 1 */}
				<section className="space-y-4">
					<Typography variant="h2">1. Édition du site</Typography>
					<Typography variant="p">
						Le site <span className="font-bold">Framly</span> est édité par{" "}
						<span className="font-bold">Pierre Nicolas</span>, agissant en
						qualité de particulier, domicilié en France.
					</Typography>
					<Typography variant="p">
						<span className="font-bold">Email :</span>{" "}
						{APP_CONFIG.SUPPORT_EMAIL}
					</Typography>
				</section>

				{/* Section 2 */}
				<section className="space-y-4">
					<Typography variant="h2">2. Hébergement et prestataires</Typography>
					<Typography variant="p">
						Le site est hébergé et exploité par les prestataires suivants :
					</Typography>
					<div className="space-y-3 rounded-(--radius) border border-border bg-surface-2 p-4">
						{providers.map((provider) => (
							<div key={provider.label}>
								<Typography variant="sm" bold className="uppercase">
									{provider.label}
								</Typography>
								<Typography variant="p" color="muted">
									{provider.value}
								</Typography>
							</div>
						))}
					</div>
				</section>

				{/* Section 3 */}
				<section className="space-y-4">
					<Typography variant="h2">3. Propriété intellectuelle</Typography>
					<Typography variant="p">
						L'ensemble des contenus publiés sur le site{" "}
						<span className="font-bold">Framly</span> (textes, logos, images,
						algorithmes, code source) est la propriété exclusive de Pierre
						Nicolas.
					</Typography>
					<Typography variant="p">
						Toute reproduction, adaptation ou exploitation de ces contenus sans
						autorisation préalable écrite est interdite et constitue une
						contrefaçon passible de poursuites judiciaires.
					</Typography>
					<Typography variant="p">
						Les utilisateurs sont autorisés à utiliser le service pour un usage
						personnel uniquement, dans le cadre de l'utilisation autorisée par
						les présentes conditions.
					</Typography>
				</section>

				{/* Section 4 */}
				<section className="space-y-4">
					<Typography variant="h2">4. Limitation de responsabilité</Typography>
					<Typography variant="p">
						Framly est fourni "tel quel" sans garantie d'aucune sorte. Pierre
						Nicolas décline toute responsabilité en cas de :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Indisponibilité ou interruption du service.",
							"Erreurs ou imprécisions des analyses IA.",
							"Perte ou altération de données.",
							"Dommages directs ou indirects résultant de l'utilisation du service.",
							"Résultats ou décisions prises basés sur les analyses fournies.",
						]}
					/>
					<Typography variant="sm" italic color="muted" className="block mt-3">
						Les analyses fournies sont à titre informatif et ne remplacent pas
						un conseil juridique ou professionnel.
					</Typography>
				</section>

				{/* Section 5 */}
				<section className="space-y-4">
					<Typography variant="h2">5. Conditions d'utilisation</Typography>
					<Typography variant="p">
						L'accès et l'utilisation du site sont soumis aux conditions
						générales publiées dans la section{" "}
						<span className="font-bold">Conditions Générales</span>.
					</Typography>
					<Typography variant="p">
						L'utilisateur s'engage à respecter la législation applicable et à ne
						pas utiliser le service à des fins illégales ou contraires à l'ordre
						public.
					</Typography>
				</section>

				{/* Section 6 */}
				<section className="space-y-4">
					<Typography variant="h2">6. Données personnelles</Typography>
					<Typography variant="p">
						Le traitement des données personnelles est soumis à la politique de
						confidentialité disponible dans la section{" "}
						<span className="font-bold">Politique de Confidentialité</span>.
					</Typography>
					<Typography variant="p">
						Vous disposez d'un droit d'accès, de rectification et de suppression
						de vos données conformément au RGPD. Pour exercer ces droits,
						veuillez contacter{" "}
						<span className="font-bold">{APP_CONFIG.SUPPORT_EMAIL}</span>.
					</Typography>
				</section>

				{/* Section 7 */}
				<section className="space-y-4">
					<Typography variant="h2">7. Droit applicable</Typography>
					<Typography variant="p">
						Les présentes mentions légales sont régies par le droit français.
					</Typography>
					<Typography variant="p">
						En cas de litige, les utilisateurs peuvent saisir les juridictions
						compétentes ou le tribunal d'instance du lieu du domicile du
						défendeur.
					</Typography>
				</section>

				{/* Section 8 */}
				<section className="space-y-4">
					<Typography variant="h2">8. Modifications</Typography>
					<Typography variant="p">
						Pierre Nicolas se réserve le droit de modifier les présentes
						mentions légales à tout moment. Les modifications sont effectives
						dès leur publication sur le site.
					</Typography>
					<Typography variant="p">
						L'utilisation continue du site après modification constitue
						l'acceptation des nouvelles mentions légales.
					</Typography>
				</section>

				{/* Section 9 */}
				<section className="space-y-4">
					<Typography variant="h2">9. Signalement d'abus</Typography>
					<Typography variant="p">
						Si vous constatez un contenu illégal ou une violation des droits,
						veuillez le signaler à{" "}
						<span className="font-bold">{APP_CONFIG.SUPPORT_EMAIL}</span> au
						plus tôt. Nous traiterons votre demande dans les meilleurs délais.
					</Typography>
				</section>
			</div>
			{/* Footer */}
			<div className="border-t border-border pt-8 text-center">
				<Typography variant="sm" color="muted">
					Une question sur votre vie privée ?{" "}
					<Link
						href="/contact"
						className="text-primary hover:underline font-medium"
					>
						Contactez-nous
					</Link>
					.
				</Typography>
			</div>
		</div>
	);
}
