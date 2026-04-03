"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";
import { Alert } from "../ui/Alert";

export function LoginForm() {
	const { login } = useUser();
	const [loading, setLoading] = useState(false);
	const [resetLoading, setResetLoading] = useState(false);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [authError, setAuthError] = useState<string | null>(null);

	const handleForgotPassword = async () => {
		setAuthError(null);

		if (!email.trim()) {
			setAuthError("Veuillez entrer votre email.");
			return;
		}

		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
			setAuthError("Email invalide.");
			return;
		}

		setResetLoading(true);
		try {
			await apiClient.post("/auth/forgot-password", { email });
			toast.success("Lien de réinitialisation envoyé !");
		} catch (error: unknown) {
			setAuthError("Erreur lors de l'envoi de l'email");
		} finally {
			setResetLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setAuthError(null);

		if (!email.trim() || !password.trim()) {
			setAuthError("Email ou mot de passe manquant.");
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
			setAuthError("Email ou mot de passe incorrect");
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
				<FormField id="email" label="Email">
					<Input
						id="email"
						type="email"
						placeholder="expert@framly.com"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
					/>
				</FormField>

				<FormField
					id="password"
					label="Mot de passe"
					action={
						<button
							type="button"
							onClick={handleForgotPassword}
							disabled={resetLoading || !email.trim()}
							className="text-sm font-medium text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{resetLoading ? "Envoi..." : "Mot de passe oublié ?"}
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
					Se connecter
				</Button>
			</form>
		</div>
	);
}
