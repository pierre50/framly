import { APP_CONFIG } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { Resend } from "resend";

// ─── Layout ──────────────────────────────────────────────────────────────────

function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function buildEmail(content: string, title?: string): string {
	return `
		<!DOCTYPE html>
		<html>
		<head>
			<style>
				.button {
					background-color: #2563eb;
					color: white !important;
					padding: 12px 24px;
					text-decoration: none;
					border-radius: 8px;
					font-weight: bold;
					display: inline-block;
				}
				.container {
					font-family: sans-serif;
					color: #333;
					max-width: 600px;
					margin: 0 auto;
					text-align: center;
					padding: 20px;
				}
				.box {
					background: #f8fafc;
					border-radius: 8px;
					padding: 16px 20px;
					margin: 20px 0;
					text-align: left;
				}
				.small {
					font-size: 12px;
					color: #666;
				}
				.muted {
					font-size: 12px;
					color: #999;
				}
				hr {
					border: 0;
					border-top: 1px solid #eee;
					margin: 20px 0;
				}
			</style>
		</head>
		<body>
			<div class="container">
				<img src="https://www.framly.fr/logo.png" alt="Framly Logo" width="150" style="margin-bottom: 20px;">
				${title ? `<h2>${title}</h2>` : ""}
				${content}
				<hr>
				<p class="muted">&copy; ${new Date().getFullYear()} Framly. Tous droits réservés.</p>
			</div>
		</body>
		</html>
	`;
}

function cta(label: string, href: string): string {
	return `<div style="margin: 30px 0;"><a href="${href}" class="button">${label}</a></div>`;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export class MailService {
	private resend: Resend;

	constructor(private fastify: FastifyInstance) {
		this.resend = new Resend(this.fastify.config.RESEND_API_KEY);
	}

	async sendContactEmail(payload: {
		email: string;
		name: string;
		message: string;
		subject: string;
	}) {
		const { email, name, message, subject } = payload;
		const safeEmail = escapeHtml(email);
		const safeName = escapeHtml(name);
		const safeMessage = escapeHtml(message);
		const safeSubject = escapeHtml(subject);

		await this.resend.emails.send({
			from: "Contact Framly <noreply@framly.fr>",
			to: APP_CONFIG.SUPPORT_EMAIL,
			replyTo: email,
			subject: `[Contact] ${safeSubject}`,
			html: buildEmail(
				`
				<p><strong>De :</strong> ${safeName} (${safeEmail})</p>
				<p><strong>Sujet :</strong> ${safeSubject}</p>
				<div class="box">
					<p style="white-space: pre-wrap; margin: 0;">${safeMessage}</p>
				</div>
			`,
				"Nouveau message de contact",
			),
		});
	}

	async sendAlreadyRegisteredEmail(email: string) {
		await this.resend.emails.send({
			from: "Framly <noreply@framly.fr>",
			to: email,
			subject: "Tentative d'inscription sur Framly",
			html: buildEmail(
				`
				<p>Nous avons reçu une demande d'inscription avec cette adresse, mais un compte Framly lui est déjà associé.</p>
				<p>Si c'est vous, connectez-vous directement. Si vous avez oublié votre mot de passe, vous pouvez le réinitialiser depuis la page de connexion.</p>
				${cta("Se connecter", "https://www.framly.fr/login")}
				<p class="small">Si vous n'êtes pas à l'origine de cette tentative, ignorez cet email. Votre compte est en sécurité.</p>
			`,
				"Un compte existe déjà",
			),
		});
	}

	async sendWelcomeEmail(email: string, firstName: string) {
		const safeFirstName = escapeHtml(firstName);

		await this.resend.emails.send({
			from: "Framly <noreply@framly.fr>",
			to: email,
			subject: "Bienvenue sur Framly 👋",
			html: buildEmail(
				`
				<p>Merci de vous être inscrit, <strong>${safeFirstName}</strong> !</p>
				<p>Framly analyse vos devis travaux grâce à l'IA — vérification légale, détection des anomalies de prix, comparaison automatique entre plusieurs devis.</p>
				<p>Vous bénéficiez de <strong>3 analyses gratuites</strong> pour commencer.</p>
				${cta("Lancer ma première analyse", "https://www.framly.fr/dashboard")}
				<div class="box" style="text-align: left;">
					<p style="margin: 0 0 8px; font-weight: bold;">Ce que vous pouvez faire :</p>
					<p style="margin: 4px 0;">✓ Analyser un devis — vérification SIRET, BODACC, RGE, prix</p>
					<p style="margin: 4px 0;">✓ Comparer plusieurs devis automatiquement</p>
					<p style="margin: 4px 0;">✓ Estimer le budget de votre projet par description ou photos</p>
				</div>
				<p class="small">Si vous n'êtes pas à l'origine de cette inscription, contactez-nous à ${APP_CONFIG.SUPPORT_EMAIL}.</p>
			`,
				`Bienvenue sur Framly !`,
			),
		});
	}

	async sendAnalysisReadyEmail(payload: {
		email: string;
		firstName: string;
		projectName: string;
		projectId: string;
	}) {
		const { email, firstName, projectName, projectId } = payload;
		const safeFirstName = escapeHtml(firstName);
		const safeProjectName = escapeHtml(projectName);

		await this.resend.emails.send({
			from: "Framly <noreply@framly.fr>",
			to: email,
			subject: `Votre analyse est prête — ${safeProjectName}`,
			html: buildEmail(
				`
				<p>Bonjour <strong>${safeFirstName}</strong>,</p>
				<p>L'analyse de votre projet <strong>${safeProjectName}</strong> vient d'être finalisée.</p>
				<p>Score global, points forts, alertes détectées, conformité légale — tout est disponible dans votre tableau de bord.</p>
				${cta("Voir mon analyse", `https://www.framly.fr/projects/${projectId}`)}
				<p class="small">Si vous n'êtes pas à l'origine de cette analyse, contactez-nous à ${APP_CONFIG.SUPPORT_EMAIL}.</p>
			`,
				"Votre analyse est prête ✓",
			),
		});
	}
}
