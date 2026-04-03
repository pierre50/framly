"use client";

import { APP_CONFIG } from "@framly/shared";
import { HelpCircle, type LucideIcon, Mail, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { ContactForm } from "@/components/public/ContactForm";
import { Callout } from "@/components/ui/Callout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { useUser } from "@/context/UserContext";

export default function SupportPage() {
	const { profile } = useUser();

	const planLabel = profile?.planType === "pro" ? "Plan Pro" : "Plan Gratuit";

	return (
		<div className="space-y-8">
			<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
				<div className="space-y-4">
					<InfoCard
						icon={Mail}
						title="Email"
						desc={APP_CONFIG.SUPPORT_EMAIL}
						variant="primary"
					/>
					<InfoCard
						icon={MessageSquare}
						title="Réponse"
						desc="24-48h ouvrés"
						variant="success"
					/>
					<InfoCard
						icon={HelpCircle}
						title="FAQ"
						desc="Consultez nos réponses"
						variant="primary"
						actionLink="/faq"
					/>
				</div>

				<Card className="md:col-span-2 ">
					<CardHeader>
						<CardTitle>Envoyez-nous un message</CardTitle>
					</CardHeader>
					<CardContent>
						<ContactForm
							defaultValues={{
								subject: `Support - ${planLabel}`,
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
