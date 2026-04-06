"use client";

import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useLanguage } from "@/context/LanguageContext";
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
	const { copy } = useLanguage();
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
			toast.error(copy.contactForm.invalidForm);
			return;
		}

		setIsSubmitting(true);
		try {
			await apiClient.post("/contact", formData);
			setIsSent(true);
			toast.success(copy.contactForm.success);
		} catch (error: unknown) {
			toast.error(getErrorMessage(error, copy.contactForm.error));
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
				<Typography variant="h2">{copy.contactForm.sentTitle}</Typography>
				<Typography variant="p" color="muted">
					{copy.contactForm.sentDescription}
				</Typography>
				<Button
					variant="outline"
					onClick={() => setIsSent(false)}
					className="mt-4"
				>
					{copy.contactForm.sendAnother}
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
					label={copy.contactForm.nameLabel}
					error={
						formData.name.length > 0 && !isNameValid
							? copy.contactForm.nameError
							: null
					}
				>
					<Input
						id="name"
						placeholder={copy.contactForm.namePlaceholder}
						value={formData.name}
						error={formData.name.length > 0 && !isNameValid}
						onChange={(e) => setFormData({ ...formData, name: e.target.value })}
					/>
				</FormField>

				<FormField
					id="email"
					label={copy.contactForm.emailLabel}
					error={
						formData.email.length > 5 && !isEmailValid
							? copy.contactForm.emailError
							: null
					}
				>
					<Input
						id="email"
						type="email"
						placeholder={copy.contactForm.emailPlaceholder}
						value={formData.email}
						error={formData.email.length > 5 && !isEmailValid}
						onChange={(e) =>
							setFormData({ ...formData, email: e.target.value })
						}
					/>
				</FormField>
			</div>

			<FormField id="subject" label={copy.contactForm.subjectLabel}>
				<Input
					id="subject"
					placeholder={copy.contactForm.subjectPlaceholder}
					value={formData.subject}
					onChange={(e) =>
						setFormData({ ...formData, subject: e.target.value })
					}
				/>
			</FormField>

			<FormField
				id="message"
				label={copy.contactForm.messageLabel}
				error={
					formData.message.length > 0 && !isMessageValid
						? copy.contactForm.messageError
						: null
				}
			>
				<Textarea
					id="message"
					placeholder={copy.contactForm.messagePlaceholder}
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
				{copy.contactForm.submit}
			</Button>
		</form>
	);
}
