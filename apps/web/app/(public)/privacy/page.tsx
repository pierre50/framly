import { APP_CONFIG } from "@framly/shared";
import { EyeOff, Lock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";

export const metadata: Metadata = {
	title: "Politique de confidentialité | Framly",
	alternates: {
		canonical: "https://www.framly.fr/privacy",
	},
};

export default function PrivacyPage() {
	const lastUpdate = "13 mars 2026";

	return (
		<div className="space-y-12">
			<div className="text-center space-y-4">
				<Typography variant="h1">Politique de Confidentialité</Typography>
				<Typography variant="p" color="muted">
					Dernière mise à jour : {lastUpdate}
				</Typography>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<Lock className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Sécurité
							</Typography>
							<Typography variant="p">
								Chiffrement de vos documents et données.
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<EyeOff className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								Vie Privée
							</Typography>
							<Typography variant="p">
								Vos données ne sont jamais revendues.
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent>
						<div className="text-center space-y-2">
							<ShieldCheck className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								RGPD
							</Typography>
							<Typography variant="p">
								Conformité totale avec les normes UE.
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="space-y-8">
				<section className="space-y-4">
					<Typography variant="h2">1. Collecte des données</Typography>
					<Typography variant="p">
						Dans le cadre de l'utilisation de{" "}
						<span className="font-bold">Framly</span>, nous collectons les
						informations suivantes :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Informations de compte (Nom, Email) via authentification sécurisée.",
							"Documents uploadés (Devis, factures) pour analyse automatisée.",
							"Photos de chantiers pour les simulations de budget.",
							"Données de navigation techniques (IP, Device, Analytics).",
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">2. Utilisation des données</Typography>
					<Typography variant="p">
						Vos données sont utilisées exclusivement pour :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Extraire et analyser les informations de vos documents (OCR).",
							"Fournir des analyses IA sur les prix et conformité.",
							"Générer des simulations et comparaisons de devis.",
							"Vous contacter pour le support technique.",
						]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">3. Traitement des documents</Typography>
					<div className="space-y-4 rounded-(--radius) border border-border bg-surface-2 p-4">
						<div>
							<Typography variant="h3">Analyse de devis (OCR)</Typography>
							<Typography variant="p" className="mt-2">
								Lors de l'upload d'un devis ou d'une facture, nous utilisons un
								service OCR (reconnaissance optique de caractères) pour extraire
								automatiquement les prix, matériaux et détails techniques.
							</Typography>
							<Typography
								variant="sm"
								italic
								color="muted"
								className="mt-2 block"
							>
								Cette opération est{" "}
								<span className="font-bold">obligatoire</span> pour analyser vos
								devis.
							</Typography>
						</div>
						<div className="border-t border-border pt-4">
							<Typography variant="h3">Simulations de budget</Typography>
							<Typography variant="p" className="mt-2">
								Pour les simulations basées sur des photos ou des estimations
								textuelles, les photos sont analysées directement par notre IA
								sans extraction OCR.
							</Typography>
						</div>
					</div>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						4. Partage avec des prestataires tiers
					</Typography>
					<Typography variant="p">
						Nous utilisons les prestataires de confiance suivants :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Supabase : Stockage sécurisé de vos projets et données.",
							"Stripe : Traitement des paiements (PCI-DSS conforme).",
							"Resend : Envoi d'emails de support et notifications.",
							"OpenAI : Analyse IA des documents et génération de rapports.",
						]}
					/>
					<Alert variant="primary">
						<span className="font-bold">Important :</span> Aucune donnée
						personnelle permettant de vous identifier n'est conservée par ces
						prestataires après traitement. Les données sont traitées de manière
						anonymisée ou supprimées automatiquement selon les délais
						contractuels.
					</Alert>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						5. Utilisation anonymisée des données
					</Typography>
					<Typography variant="p">
						Pour améliorer continuellement nos services, nous analysons
						certaines données de manière{" "}
						<span className="font-bold">entièrement anonymisée</span> :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Prix moyens par catégorie de travaux et région.",
							"Patterns d'anomalies détectées (sans identifier l'utilisateur).",
							"Évolution des prix du marché au fil du temps.",
						]}
					/>
					<Typography variant="p" className="mt-3">
						Ces données ne peuvent <span className="font-bold">jamais</span>{" "}
						être revendues ou utilisées à des fins commerciales sans votre
						consentement explicite.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">6. Durée de conservation</Typography>
					{[
						{
							label: "Projets actifs",
							desc: "Conservés tant que votre compte est actif.",
						},
						{
							label: "Projets archivés",
							desc: "Conservés pendant 2 ans après archivage, puis supprimés automatiquement.",
						},
						{
							label: "Données de compte",
							desc: "Supprimées immédiatement à votre demande de fermeture de compte.",
						},
						{
							label: "Analytics et logs",
							desc: "Conservés 90 jours maximum, puis anonymisés.",
						},
					].map((item) => (
						<div key={item.label}>
							<Typography variant="p" bold className="uppercase">
								{item.label}
							</Typography>
							<Typography variant="p">{item.desc}</Typography>
						</div>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">7. Cookies et suivi</Typography>
					<Typography variant="p">
						Nous utilisons des cookies essentiels uniquement pour :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Maintenir votre session de connexion.",
							"Mémoriser vos préférences (mode sombre, langue).",
							"Analytics basique (nombre de visites) via Vercel Analytics.",
						]}
					/>
					<Typography variant="p" className="mt-3">
						Aucun cookie de tracking publicitaire n'est utilisé. Vous pouvez
						refuser les cookies non-essentiels à tout moment.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">8. Vos droits (RGPD)</Typography>
					<Typography variant="p">
						Vous disposez des droits suivants sur vos données :
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Droit d'accès : Obtenir une copie de vos données.",
							"Droit de rectification : Corriger des informations inexactes.",
							"Droit à l'oubli : Demander la suppression de vos données.",
							"Droit à la portabilité : Exporter vos données dans un format standard.",
							"Droit d'opposition : Refuser certains traitements.",
						]}
					/>
					<Typography variant="p" className="mt-3">
						Pour exercer ces droits, contactez-nous à{" "}
						<span className="font-bold">{APP_CONFIG.SUPPORT_EMAIL}</span>.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">9. Sécurité des données</Typography>
					<List
						variant="dot"
						size="default"
						items={[
							"Chiffrement TLS/SSL pour tous les transferts.",
							"Authentification sécurisée (JWT + sessions).",
							"Stockage chiffré des documents sensibles.",
							"Audits de sécurité réguliers et conformité SOC2.",
						]}
					/>
				</section>
			</div>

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
