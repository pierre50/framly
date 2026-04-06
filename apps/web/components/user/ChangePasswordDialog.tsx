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
import { useLanguage } from "@/context/LanguageContext";
import { apiClient } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/utils";
import { PasswordRequirements } from "../auth/PasswordRequirement";

export function ChangePasswordDialog() {
	const { copy } = useLanguage();
	const [open, setOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const passwordValidation = validatePasswordFrontend(newPassword);
	const passwordError =
		newPassword.length > 0
			? !passwordValidation.isValid
				? copy.settings.security.changePassword.passwordRulesError
				: null
			: null;

	const passwordsMatch = newPassword === confirmPassword;
	const confirmError =
		confirmPassword.length > 0 && !passwordsMatch
			? copy.settings.security.changePassword.passwordMismatch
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

			toast.success(copy.settings.security.changePassword.success);
			setOpen(false);
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
		} catch (error: unknown) {
			toast.error(
				getErrorMessage(error, copy.settings.security.changePassword.error),
			);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="outline" leftIcon={Lock}>
					{copy.settings.security.changePassword.trigger}
				</Button>
			</DialogTrigger>

			<DialogContent className="sm:max-w-100">
				<form onSubmit={handleSubmit} className="space-y-4">
					<DialogHeader>
						<DialogTitle>{copy.settings.security.changePassword.title}</DialogTitle>
						<DialogDescription>
							{copy.settings.security.changePassword.description}
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-4 py-2">
						<FormField
							id="currentPassword"
							label={copy.settings.security.changePassword.currentPassword}
						>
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
								label={copy.settings.security.changePassword.newPassword}
								error={passwordError}
							>
								<PasswordInput
									id="newPassword"
									required
									value={newPassword}
									onChange={(e) => setNewPassword(e.target.value)}
									error={!!passwordError}
									placeholder={
										copy.settings.security.changePassword.newPasswordPlaceholder
									}
								/>

								{newPassword && (
									<PasswordRequirements validation={passwordValidation} />
								)}
							</FormField>

							<FormField
								id="confirmPassword"
								label={copy.settings.security.changePassword.confirmPassword}
								error={confirmError}
							>
								<PasswordInput
									id="confirmPassword"
									required
									value={confirmPassword}
									onChange={(e) => setConfirmPassword(e.target.value)}
									error={!!confirmError}
									placeholder={
										copy.settings.security.changePassword
											.confirmPasswordPlaceholder
									}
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
							{copy.settings.security.changePassword.save}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
