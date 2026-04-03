"use client";

import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "../ui/Typography";

interface VerifyEmailMessageProps {
	email: string;
	onBack: () => void;
}

export function VerifyEmailMessage({ email, onBack }: VerifyEmailMessageProps) {
	return (
		<div className="flex flex-col items-center text-center space-y-6">
			<div className="bg-primary/10 p-4 rounded-full">
				<MailCheck className="h-12 w-12 text-primary" />
			</div>

			<div className="space-y-2">
				<Typography variant="h3">Vérifiez vos emails</Typography>
				<Typography>
					Un lien de confirmation a été envoyé à <br />
					<span className="font-semibold">{email}</span>.
				</Typography>
			</div>

			<Typography>
				Votre compte sera activé dès que vous aurez cliqué sur le lien.
			</Typography>

			<Button fullWidth onClick={onBack}>
				Retour à la connexion
			</Button>
		</div>
	);
}
