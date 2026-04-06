"use client";

import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { Typography } from "../ui/Typography";

interface VerifyEmailMessageProps {
	email: string;
	onBack: () => void;
}

export function VerifyEmailMessage({ email, onBack }: VerifyEmailMessageProps) {
	const { copy } = useLanguage();

	return (
		<div className="flex flex-col items-center text-center space-y-6">
			<div className="bg-primary/10 p-4 rounded-full">
				<MailCheck className="h-12 w-12 text-primary" />
			</div>

			<div className="space-y-2">
				<Typography variant="h3">{copy.auth.verifyEmail.title}</Typography>
				<Typography>
					{copy.auth.verifyEmail.descriptionPrefix} <br />
					<span className="font-semibold">{email}</span>.
				</Typography>
			</div>

			<Typography>{copy.auth.verifyEmail.accountActivated}</Typography>

			<Button fullWidth onClick={onBack}>
				{copy.auth.verifyEmail.backToLogin}
			</Button>
		</div>
	);
}
