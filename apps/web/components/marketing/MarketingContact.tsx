"use client";

import { APP_CONFIG } from "@framly/shared";
import { Check, Mail, MessageSquare } from "lucide-react";
import { ContactForm } from "@/components/public/ContactForm";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { useLanguage } from "@/context/LanguageContext";
import { MarketingTypography } from "./MarketingTypography";

export function MarketingContact() {
	const { copy } = useLanguage();

	return (
		<div className="max-w-6xl mx-auto px-6 pb-24">
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
				<div className="marketing-reveal marketing-delay-1 order-2 space-y-10 lg:order-1 lg:col-span-5">
					<div className="space-y-6">
						<MarketingTypography variant="cardTitle" className="uppercase">
							{copy.marketing.contact.title}
						</MarketingTypography>
						<ul className="space-y-6">
							{copy.marketing.contact.reasons.map((item) => (
								<li key={item.title} className="flex gap-4">
									<div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-reward-soft text-success">
										<Check size={14} className="stroke-[3]" />
									</div>
									<div>
										<MarketingTypography
											variant="cardTitle"
											className="text-base"
										>
											{item.title}
										</MarketingTypography>
										<MarketingTypography
											variant="body"
											color="muted"
											className="text-sm"
										>
											{item.description}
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
								{copy.marketing.contact.email}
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
								{copy.marketing.contact.response}
							</MarketingTypography>
							<MarketingTypography variant="body" className="text-sm font-bold">
								{copy.marketing.contact.responseDelay}
							</MarketingTypography>
						</div>
					</div>
				</div>

				<div className="marketing-reveal marketing-delay-2 order-1 lg:order-2 lg:col-span-7">
					<div className="relative group">
						<Card className="relative overflow-hidden rounded-[2.5rem] border border-white/8 bg-surface/82 shadow-[0_32px_64px_-20px_rgba(0,0,0,0.75)]">
							<div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/18 to-transparent" />
							<CardHeader className="border-b border-border bg-surface-2/60 p-8">
								<MarketingTypography variant="cardTitle">
									{copy.marketing.contact.formTitle}
								</MarketingTypography>
								<MarketingTypography
									variant="body"
									color="muted"
									className="text-base"
								>
									{copy.marketing.contact.formDescription}
								</MarketingTypography>
							</CardHeader>
							<CardContent className="p-8">
								<ContactForm
									defaultValues={{
										subject: copy.marketing.contact.defaultSubject,
									}}
								/>
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
}
