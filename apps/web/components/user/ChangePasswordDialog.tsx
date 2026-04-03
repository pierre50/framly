"use client";

import { validatePasswordFrontend } from "@framly/shared";
import { Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Separator } from "@/components/ui/Separator";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/utils";
import { PasswordRequirements } from "../auth/PasswordRequirement";

export function ChangePasswordDialog() {
	const [open, setOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const passwordValidation = validatePasswordFrontend(newPassword);
	const passwordError =
		newPassword.length > 0
			? !passwordValidation.isValid
				? "Le mot de passe ne respecte pas tous les critères"
				: null
			: null;

	const passwordsMatch = newPassword === confirmPassword;
	const confirmError =
		confirmPassword.length > 0 && !passwordsMatch
			? "Les mots de passe ne correspondent pas"
			: null;

	const canSubmit =
		currentPassword.length > 0 &&
		passwordValidation.isValid &&
		passwordsMatch &&
		!isLoading;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!canSubmit) return;

		setIsLoading(true);
		try {
			await apiClient.patch("/profiles/password", {
				currentPassword,
				newPassword,
			});

			toast.success("Mot de passe mis à jour.");
			setOpen(false);
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
		} catch (error: unknown) {
			toast.error(getErrorMessage(error, "Erreur de mise à jour"));
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="outline" leftIcon={Lock}>
					Modifier le mot de passe
				</Button>
			</DialogTrigger>

			<DialogContent className="sm:max-w-100">
				<form onSubmit={handleSubmit} className="space-y-4">
					<DialogHeader>
						<DialogTitle>Sécurité</DialogTitle>
						<DialogDescription>
							Modifiez votre mot de passe pour sécuriser votre accès.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-4 py-2">
						<FormField id="currentPassword" label="Mot de passe actuel">
							<PasswordInput
								id="currentPassword"
								required
								value={currentPassword}
								onChange={(e) => setCurrentPassword(e.target.value)}
							/>
						</FormField>

						<Separator className="opacity-50" />

						<div className="space-y-4">
							<FormField
								id="newPassword"
								label="Nouveau mot de passe"
								error={passwordError}
							>
								<PasswordInput
									id="newPassword"
									required
									value={newPassword}
									onChange={(e) => setNewPassword(e.target.value)}
									error={!!passwordError}
									placeholder="Au moins 8 caractères"
								/>

								{newPassword && (
									<PasswordRequirements validation={passwordValidation} />
								)}
							</FormField>

							<FormField
								id="confirmPassword"
								label="Confirmation"
								error={confirmError}
							>
								<PasswordInput
									id="confirmPassword"
									required
									value={confirmPassword}
									onChange={(e) => setConfirmPassword(e.target.value)}
									error={!!confirmError}
									placeholder="Retapez votre nouveau mot de passe"
								/>
							</FormField>
						</div>
					</div>

					<DialogFooter>
						<Button
							type="submit"
							loading={isLoading}
							disabled={!canSubmit}
							className="w-full sm:w-auto"
						>
							Sauvegarder
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
