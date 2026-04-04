"use client";

import { APP_CONFIG } from "@framly/shared";
import { Check, Mail, MessageSquare } from "lucide-react";
import { ContactForm } from "@/components/public/ContactForm";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingContact() {
	return (
		<div className="max-w-6xl mx-auto px-6 pb-24">
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
				{/* Colonne gauche (5/12) */}
				<div className="lg:col-span-5 space-y-10 order-2 lg:order-1">
					<div className="space-y-6">
						<MarketingTypography variant="cardTitle" className="uppercase">
							Pourquoi nous contacter ?
						</MarketingTypography>
						<ul className="space-y-6">
							{[
								{
									t: "Support produit",
									d: "On vous aide a comprendre le workflow, les etapes et les bons reglages pour vos videos.",
								},
								{
									t: "Questions compte & pricing",
									d: "Besoin d'aide sur votre offre, vos generations ou votre acces Stripe ? On vous repond rapidement.",
								},
								{
									t: "Feedback & partenariats",
									d: "Vous testez Framly pour un usage contenu, media ou agence ? Parlons-en.",
								},
							].map((item) => (
								<li key={item.t} className="flex gap-4">
									<div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-reward-soft text-success">
										<Check size={14} className="stroke-[3]" />
									</div>
									<div>
										<MarketingTypography
											variant="cardTitle"
											className="text-base"
										>
											{item.t}
										</MarketingTypography>
										<MarketingTypography
											variant="body"
											color="muted"
											className="text-sm"
										>
											{item.d}
										</MarketingTypography>
									</div>
								</li>
							))}
						</ul>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<a
							href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`}
							className="group rounded-2xl border border-border bg-surface/70 p-4 transition-colors hover:border-primary/30"
						>
							<Mail
								className="text-primary mb-2 group-hover:scale-110 transition-transform"
								size={20}
							/>
							<MarketingTypography
								variant="overline"
								color="muted"
								className="block mb-0.5"
							>
								Email
							</MarketingTypography>
							<MarketingTypography
								variant="body"
								className="text-sm font-bold truncate"
							>
								{APP_CONFIG.SUPPORT_EMAIL}
							</MarketingTypography>
						</a>
						<div className="rounded-2xl border border-border bg-surface/70 p-4">
							<MessageSquare className="text-primary mb-2" size={20} />
							<MarketingTypography
								variant="overline"
								color="muted"
								className="block mb-0.5"
							>
								Reponse
							</MarketingTypography>
							<MarketingTypography variant="body" className="text-sm font-bold">
								Sous 24-48h
							</MarketingTypography>
						</div>
					</div>
				</div>

				{/* Colonne droite (7/12) */}
				<div className="lg:col-span-7 order-1 lg:order-2">
					<div className="relative group">
						<div className="absolute -inset-4 bg-gradient-to-tr from-primary/10 to-transparent blur-3xl opacity-50" />
						<Card className="relative overflow-hidden rounded-[2.5rem] border border-border bg-surface shadow-[0_32px_64px_-20px_rgba(0,0,0,0.75)]">
							<CardHeader className="border-b border-border bg-surface-2/60 p-8">
								<MarketingTypography variant="cardTitle">
									Envoyez-moi un message
								</MarketingTypography>
								<MarketingTypography
									variant="body"
									color="muted"
									className="text-base"
								>
									On revient vers vous avec une reponse personnalisee.
								</MarketingTypography>
							</CardHeader>
							<CardContent className="p-8">
								<ContactForm
									defaultValues={{ subject: "Assistance Framly" }}
								/>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
}
