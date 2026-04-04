"use client";

import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/utils";
import { Typography } from "../ui/Typography";

interface ContactFormProps {
	defaultValues?: {
		name?: string;
		email?: string;
		subject?: string;
	};
}

export function ContactForm({ defaultValues }: ContactFormProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isSent, setIsSent] = useState(false);

	// Formulaire contrôlé
	const [formData, setFormData] = useState({
		name: defaultValues?.name || "",
		email: defaultValues?.email || "",
		subject: defaultValues?.subject || "",
		message: "",
	});

	// Logique de validation simple
	const isEmailValid =
		formData.email.includes("@") && formData.email.includes(".");
	const isMessageValid = formData.message.trim().length >= 10;
	const isNameValid = formData.name.trim().length >= 2;

	const canSubmit =
		isEmailValid && isMessageValid && isNameValid && formData.subject;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!canSubmit) {
			toast.error("Veuillez remplir correctement tous les champs.");
			return;
		}

		setIsSubmitting(true);
		try {
			await apiClient.post("/contact", formData);
			setIsSent(true);
			toast.success("Message envoyé !");
		} catch (error: unknown) {
			toast.error(getErrorMessage(error, "Erreur lors de l'envoi"));
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isSent) {
		return (
			<div className="flex flex-col items-center justify-center py-12 text-center space-y-4 animate-in fade-in zoom-in duration-500">
				<div className="flex h-16 w-16 items-center justify-center rounded-full border border-success/20 bg-reward-soft text-success">
					<CheckCircle2 size={32} />
				</div>
				<Typography variant="h2">C'est envoyé !</Typography>
				<Typography variant="p" color="muted">
					Merci pour votre message. Nous reviendrons vers vous très rapidement.
				</Typography>
				<Button
					variant="outline"
					onClick={() => setIsSent(false)}
					className="mt-4"
				>
					Envoyer un autre message
				</Button>
			</div>
		);
	}

	return (
		<form
			onSubmit={handleSubmit}
			className="space-y-6 animate-in fade-in duration-500"
			noValidate
		>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<FormField
					id="name"
					label="Votre nom"
					error={
						formData.name.length > 0 && !isNameValid ? "Nom trop court" : null
					}
				>
					<Input
						id="name"
						placeholder="Jean Dupont"
						value={formData.name}
						error={formData.name.length > 0 && !isNameValid}
						onChange={(e) => setFormData({ ...formData, name: e.target.value })}
					/>
				</FormField>

				<FormField
					id="email"
					label="Email"
					error={
						formData.email.length > 5 && !isEmailValid ? "Email invalide" : null
					}
				>
					<Input
						id="email"
						type="email"
						placeholder="jean@entreprise.fr"
						value={formData.email}
						error={formData.email.length > 5 && !isEmailValid}
						onChange={(e) =>
							setFormData({ ...formData, email: e.target.value })
						}
					/>
				</FormField>
			</div>

			<FormField id="subject" label="Sujet">
				<Input
					id="subject"
					placeholder="Comment puis-je vous aider ?"
					value={formData.subject}
					onChange={(e) =>
						setFormData({ ...formData, subject: e.target.value })
					}
				/>
			</FormField>

			<FormField
				id="message"
				label="Message"
				error={
					formData.message.length > 0 && !isMessageValid
						? "Minimum 10 caractères"
						: null
				}
			>
				<Textarea
					id="message"
					placeholder="Dites-nous en plus sur votre besoin..."
					className="min-h-[150px] resize-none"
					value={formData.message}
					error={formData.message.length > 0 && !isMessageValid}
					onChange={(e) =>
						setFormData({ ...formData, message: e.target.value })
					}
				/>
			</FormField>

			<Button
				type="submit"
				variant="primary"
				loading={isSubmitting}
				disabled={!canSubmit}
				fullWidth
				leftIcon={Send}
			>
				Envoyer mon message
			</Button>
		</form>
	);
}
