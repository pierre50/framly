"use client";

import { APP_CONFIG } from "@framly/shared";
import { Globe, Mail, User } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingPublicPageShell } from "@/components/marketing/MarketingPublicPageShell";

export function MentionsContent() {
	const { copy } = useLanguage();
	const mentionsCopy = copy.public.mentions;

	return (
		<MarketingPublicPageShell
			title={mentionsCopy.title}
			description={`${mentionsCopy.lastUpdateLabel} ${mentionsCopy.lastUpdate}`}
			containerSize="7xl"
			className="pb-12 md:pb-16"
		>
			<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<User className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{mentionsCopy.pillars.editor.title}
							</Typography>
							<Typography variant="p" color="muted">
								{mentionsCopy.pillars.editor.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<Globe className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{mentionsCopy.pillars.hosting.title}
							</Typography>
							<Typography variant="p" color="muted">
								{mentionsCopy.pillars.hosting.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<Mail className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{mentionsCopy.pillars.contact.title}
							</Typography>
							<Typography variant="p" color="muted">
								{APP_CONFIG.SUPPORT_EMAIL}
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="space-y-8">
				<section className="space-y-4">
					<Typography variant="h2">
						{mentionsCopy.sections.siteEdition.title}
					</Typography>
					<Typography variant="p">
						{mentionsCopy.sections.siteEdition.description}
					</Typography>
					<Typography variant="p">
						<span className="font-bold">
							{mentionsCopy.sections.siteEdition.emailLabel}
						</span>{" "}
						{APP_CONFIG.SUPPORT_EMAIL}
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{mentionsCopy.sections.hosting.title}
					</Typography>
					<Typography variant="p">
						{mentionsCopy.sections.hosting.description}
					</Typography>
					<div className="space-y-3 rounded-(--radius) border border-border bg-surface-2 p-4">
						{mentionsCopy.providers.map((provider) => (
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

				<section className="space-y-4">
					<Typography variant="h2">
						{mentionsCopy.sections.intellectualProperty.title}
					</Typography>
					{mentionsCopy.sections.intellectualProperty.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{mentionsCopy.sections.liability.title}
					</Typography>
					<Typography variant="p">
						{mentionsCopy.sections.liability.intro}
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[...mentionsCopy.sections.liability.items]}
					/>
					<Typography variant="sm" italic color="muted" className="block mt-3">
						{mentionsCopy.sections.liability.outro}
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{mentionsCopy.sections.terms.title}</Typography>
					{mentionsCopy.sections.terms.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{mentionsCopy.sections.personalData.title}
					</Typography>
					{mentionsCopy.sections.personalData.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{mentionsCopy.sections.law.title}</Typography>
					{mentionsCopy.sections.law.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{mentionsCopy.sections.changes.title}</Typography>
					{mentionsCopy.sections.changes.paragraphs.map((paragraph) => (
						<Typography key={paragraph} variant="p">
							{paragraph}
						</Typography>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{mentionsCopy.sections.abuse.title}</Typography>
					<Typography variant="p">
						{mentionsCopy.sections.abuse.paragraph}{" "}
						<span className="font-bold">{APP_CONFIG.SUPPORT_EMAIL}</span>.
					</Typography>
				</section>
			</div>

			<div className="border-t border-border pt-8 text-center">
				<Typography variant="sm" color="muted">
					{mentionsCopy.sections.contact.prefix}{" "}
					<Link
						href="/contact"
						className="text-primary hover:underline font-medium"
					>
						{mentionsCopy.sections.contact.link}
					</Link>
					.
				</Typography>
			</div>
		</MarketingPublicPageShell>
	);
}
