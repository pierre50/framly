"use client";

import { APP_CONFIG } from "@framly/shared";
import { HelpCircle, type LucideIcon, Mail, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { ContactForm } from "@/components/public/ContactForm";
import { Callout } from "@/components/ui/Callout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";

export default function SupportPage() {
	const { profile } = useUser();
	const { copy } = useLanguage();
	const subjectSuffix = profile?.email ? ` - ${profile.email}` : "";

	return (
		<div className="space-y-8">
			<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
				<div className="space-y-4">
					<InfoCard
						icon={Mail}
						title={copy.support.page.emailTitle}
						desc={APP_CONFIG.SUPPORT_EMAIL}
						variant="primary"
					/>
					<InfoCard
						icon={MessageSquare}
						title={copy.support.page.responseTitle}
						desc={copy.support.page.responseDelay}
						variant="success"
					/>
					<InfoCard
						icon={HelpCircle}
						title={copy.support.page.faqTitle}
						desc={copy.support.page.faqDescription}
						variant="primary"
						actionLink="/faq"
					/>
				</div>

				<Card className="md:col-span-2 ">
					<CardHeader>
						<CardTitle>{copy.support.page.formTitle}</CardTitle>
					</CardHeader>
					<CardContent>
						<ContactForm
							defaultValues={{
								subject: `${copy.support.page.defaultSubject}${subjectSuffix}`,
							}}
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}

function InfoCard({
	icon: Icon,
	title,
	desc,
	variant,
	actionLink,
}: {
	icon: LucideIcon;
	title: string;
	desc: string;
	variant?: "primary" | "success";
	actionLink?: string;
}) {
	const router = useRouter();
	return (
		<Callout
			icon={Icon}
			iconVariant={variant}
			isClickable={!!actionLink}
			onClick={() => actionLink && router.push(actionLink)}
		>
			<Typography bold>{title}</Typography>
			<Typography>{desc}</Typography>
		</Callout>
	);
}
