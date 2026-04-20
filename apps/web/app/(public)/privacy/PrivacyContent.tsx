"use client";

import { APP_CONFIG } from "@framly/shared";
import { EyeOff, Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Card, CardContent } from "@/components/ui/Card";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingPublicPageShell } from "@/components/marketing/MarketingPublicPageShell";

export function PrivacyContent() {
	const { copy } = useLanguage();
	const privacyCopy = copy.public.privacy;

	return (
		<MarketingPublicPageShell
			title={privacyCopy.title}
			description={`${privacyCopy.lastUpdateLabel} ${privacyCopy.lastUpdate}`}
			containerSize="7xl"
			className="pb-12 md:pb-16"
		>
			<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<Lock className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{privacyCopy.pillars.security.title}
							</Typography>
							<Typography variant="p">
								{privacyCopy.pillars.security.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<EyeOff className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{privacyCopy.pillars.privacy.title}
							</Typography>
							<Typography variant="p">
								{privacyCopy.pillars.privacy.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
				<Card className="marketing-card-soft border-border/80 bg-transparent">
					<CardContent>
						<div className="text-center space-y-2">
							<ShieldCheck className="mx-auto text-primary" size={24} />
							<Typography variant="p" bold>
								{privacyCopy.pillars.rgpd.title}
							</Typography>
							<Typography variant="p">
								{privacyCopy.pillars.rgpd.description}
							</Typography>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="space-y-8">
				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.collection.title}
					</Typography>
					<Typography variant="p">
						{privacyCopy.sections.collection.intro}
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.collection.items]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">{privacyCopy.sections.usage.title}</Typography>
					<Typography variant="p">{privacyCopy.sections.usage.intro}</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.usage.items]}
					/>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.processing.title}
					</Typography>
					<div className="space-y-4 rounded-(--radius) border border-border bg-surface-2 p-4">
						{privacyCopy.sections.processing.blocks.map((block) => (
							<div key={block.title}>
								<Typography variant="h3">{block.title}</Typography>
								<Typography variant="p" className="mt-2">
									{block.description}
								</Typography>
							</div>
						))}
					</div>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.providers.title}
					</Typography>
					<Typography variant="p">
						{privacyCopy.sections.providers.intro}
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.providers.items]}
					/>
					<Alert variant="primary">
						{privacyCopy.sections.providers.alert}
					</Alert>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.retention.title}
					</Typography>
					{privacyCopy.sections.retention.items.map((item) => (
						<div key={item.label}>
							<Typography variant="p" bold className="uppercase">
								{item.label}
							</Typography>
							<Typography variant="p">{item.desc}</Typography>
						</div>
					))}
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.cookies.title}
					</Typography>
					<Typography variant="p">
						{privacyCopy.sections.cookies.intro}
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.cookies.items]}
					/>
					<Typography variant="p" className="mt-3">
						{privacyCopy.sections.cookies.outro}
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.rights.title}
					</Typography>
					<Typography variant="p">{privacyCopy.sections.rights.intro}</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.rights.items]}
					/>
					<Typography variant="p" className="mt-3">
						{privacyCopy.sections.rights.outroPrefix}{" "}
						<span className="font-bold">{APP_CONFIG.SUPPORT_EMAIL}</span>.
					</Typography>
				</section>

				<section className="space-y-4">
					<Typography variant="h2">
						{privacyCopy.sections.security.title}
					</Typography>
					<List
						variant="dot"
						size="default"
						items={[...privacyCopy.sections.security.items]}
					/>
				</section>
			</div>

			<div className="border-t border-border pt-8 text-center">
				<Typography variant="sm" color="muted">
					{privacyCopy.sections.contact.prefix}{" "}
					<Link
						href="/contact"
						className="text-primary hover:underline font-medium"
					>
						{privacyCopy.sections.contact.link}
					</Link>
					.
				</Typography>
			</div>
		</MarketingPublicPageShell>
	);
}
