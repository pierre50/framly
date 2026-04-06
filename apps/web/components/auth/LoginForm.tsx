"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";
import { Alert } from "../ui/Alert";

export function LoginForm() {
	const { copy } = useLanguage();
	const { login } = useUser();
	const [loading, setLoading] = useState(false);
	const [resetLoading, setResetLoading] = useState(false);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [authError, setAuthError] = useState<string | null>(null);

	const handleForgotPassword = async () => {
		setAuthError(null);

		if (!email.trim()) {
			setAuthError(copy.auth.loginForm.enterEmail);
			return;
		}

		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			setAuthError(copy.auth.loginForm.invalidEmail);
			return;
		}

		setResetLoading(true);
		try {
			await apiClient.post("/auth/forgot-password", { email });
			toast.success(copy.auth.loginForm.resetLinkSent);
		} catch (error: unknown) {
			setAuthError(copy.auth.loginForm.resetEmailError);
		} finally {
			setResetLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setAuthError(null);

		if (!email.trim() || !password.trim()) {
			setAuthError(copy.auth.loginForm.missingCredentials);
			setLoading(false);
			return;
		}

		try {
			const response = await apiClient.post("/auth/signin", {
				email,
				password,
			});

			const { session } = response.data;

			if (session?.accessToken) {
				await login(session.accessToken, session.refreshToken);
			}
		} catch (error: unknown) {
			setAuthError(copy.auth.loginForm.invalidCredentials);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
			{authError && (
				<Alert
					variant="error"
					className="mb-4 animate-in fade-in zoom-in-95 duration-200"
				>
					{authError}
				</Alert>
			)}
			<form onSubmit={handleSubmit} className="space-y-5">
				<FormField id="email" label={copy.auth.loginForm.email}>
					<Input
						id="email"
						type="email"
						placeholder={copy.auth.loginForm.emailPlaceholder}
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
				</FormField>

				<FormField
					id="password"
					label={copy.auth.loginForm.password}
					action={
						<button
							type="button"
							onClick={handleForgotPassword}
							disabled={resetLoading || !email.trim()}
							className="text-sm font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{resetLoading
								? copy.auth.loginForm.sending
								: copy.auth.loginForm.forgotPassword}
						</button>
					}
				>
					<PasswordInput
						id="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
					/>
				</FormField>

				<Button type="submit" fullWidth loading={loading}>
					{copy.auth.loginForm.submit}
				</Button>
			</form>
		</div>
	);
}
