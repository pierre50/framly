"use client";

import {
	type InitialSignupValues,
	validatePasswordFrontend,
} from "@framly/shared";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";
import { IdentityFields } from "./IdentifyFields";
import { PasswordRequirements } from "./PasswordRequirement";

export function SignUpForm({
	initialValues,
}: {
	initialValues?: InitialSignupValues;
}) {
	const { copy } = useLanguage();
	const { login } = useUser();
	const [loading, setLoading] = useState(false);
	const [formData, setFormData] = useState({
		email: initialValues?.email ?? "",
		password: "",
		confirmPassword: "",
		firstName: initialValues?.firstName ?? "",
		lastName: initialValues?.lastName ?? "",
	});

	const passwordValidation = validatePasswordFrontend(formData.password);
	const passwordError =
		formData.password.length > 0
			? !passwordValidation.isValid
				? copy.auth.signUpForm.passwordRulesError
				: null
			: null;

	const isEmailValid =
		formData.email.includes("@") &&
		formData.email.includes(".") &&
		!formData.email.includes("+");
	const passwordMismatch =
		formData.confirmPassword.length > 0 &&
		formData.password !== formData.confirmPassword;

	const canSubmit =
		formData.email &&
		isEmailValid &&
		passwordValidation.isValid &&
		formData.confirmPassword &&
		!passwordMismatch &&
		formData.firstName &&
		formData.lastName;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!canSubmit) {
			toast.error(copy.auth.signUpForm.invalidForm);
			return;
		}

		setLoading(true);
		try {
			const response = await apiClient.post("/auth/signup", {
				email: formData.email,
				password: formData.password,
				firstName: formData.firstName,
				lastName: formData.lastName,
			});

			const { session } = response.data;

			if (session?.accessToken) {
				await login(session.accessToken, session.refreshToken);
			}
		} catch (error: unknown) {
			const msg =
				error instanceof Error
					? error.message
					: copy.auth.signUpForm.signupError;
			toast.error(msg);
		} finally {
			setLoading(false);
		}
	};

	return (
		<form
			onSubmit={handleSubmit}
			className="space-y-4 animate-in fade-in duration-500"
		>
			<IdentityFields formData={formData} setFormData={setFormData} />

			{/* Email */}
			<FormField
				id="email"
				label={copy.auth.signUpForm.email}
				error={
					formData.email.length > 5 && !isEmailValid
						? copy.auth.signUpForm.invalidEmail
						: null
				}
			>
				<Input
					id="email"
					type="email"
					required
					placeholder="expert@framly.fr"
					value={formData.email}
					error={formData.email.length > 5 && !isEmailValid}
					onChange={(e) => setFormData({ ...formData, email: e.target.value })}
				/>
			</FormField>

			{/* Password */}
			<FormField
				id="password"
				label={copy.auth.signUpForm.password}
				error={passwordError}
			>
				<PasswordInput
					id="password"
					value={formData.password}
					onChange={(e) =>
						setFormData({ ...formData, password: e.target.value })
					}
					error={!!passwordError}
					placeholder={copy.auth.signUpForm.passwordPlaceholder}
					className="h-9"
				/>

				{/* ✅ Afficher les critères du mot de passe */}
				{formData.password && (
					<PasswordRequirements validation={passwordValidation} />
				)}
			</FormField>

			<FormField
				id="confirmPassword"
				label={copy.auth.signUpForm.confirmPassword}
				error={
					passwordMismatch ? copy.auth.signUpForm.passwordMismatch : null
				}
			>
				<PasswordInput
					id="confirmPassword"
					value={formData.confirmPassword}
					onChange={(e) =>
						setFormData({ ...formData, confirmPassword: e.target.value })
					}
					error={passwordMismatch}
					placeholder={copy.auth.signUpForm.confirmPasswordPlaceholder}
					className="h-9"
				/>
			</FormField>

			<Button type="submit" fullWidth loading={loading} disabled={!canSubmit}>
				{copy.auth.signUpForm.submit}
			</Button>
		</form>
	);
}
