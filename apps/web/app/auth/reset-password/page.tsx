"use client";

import { validatePasswordFrontend } from "@framly/shared";
import { CheckCircle2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordRequirements } from "@/components/auth/PasswordRequirement";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { IconBox } from "@/components/ui/IconBox";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Typography } from "@/components/ui/Typography";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
	<div className="flex items-center justify-center min-h-screen bg-background">
		<Card className="w-full max-w-md">
			<CardContent className="flex flex-col items-center justify-center gap-4 text-center">
				{children}
			</CardContent>
		</Card>
	</div>
);

export default function ResetPasswordPage() {
	const router = useRouter();
	const { logout } = useUser();

	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [isCompleted, setIsCompleted] = useState(false);
	const [token, setToken] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const passwordValidation = validatePasswordFrontend(password);
	const passwordError =
		password.length > 0
			? !passwordValidation.isValid
				? "Le mot de passe ne respecte pas tous les critères"
				: null
			: null;

	useEffect(() => {
		const hash = window.location.hash;
		if (hash) {
			const params = new URLSearchParams(hash.substring(1));
			const accessToken = params.get("access_token");
			const errorCode = params.get("error_code");
			const errorDesc = params.get("error_description");

			if (accessToken) {
				setToken(accessToken);
			} else if (errorCode) {
				setError(
					errorDesc ? decodeURIComponent(errorDesc) : `Erreur : ${errorCode}`,
				);
			} else {
				setError(
					"Lien invalide. Assurez-vous d'avoir cliqué sur le lien reçu par email.",
				);
			}
		} else {
			setError("Lien invalide ou expiré.");
		}
	}, []);

	useEffect(() => {
		if (!isCompleted) return;
		const timer = setTimeout(() => {
			router.push("/login");
		}, 3000);
		return () => clearTimeout(timer);
	}, [isCompleted, router]);

	const handleReset = async (e: React.FormEvent) => {
		e.preventDefault();

		setLoading(true);

		try {
			await apiClient.post("/auth/reset-password", { password }, false, {
				Authorization: `Bearer ${token}`,
			});

			setIsCompleted(true);
			toast.success("Mot de passe mis à jour avec succès !");
			logout();
		} catch (error: unknown) {
			console.error(error);
			toast.error("Erreur lors de la mise à jour. Le lien a peut-être expiré.");
		} finally {
			setLoading(false);
		}
	};

	if (isCompleted) {
		return (
			<PageWrapper>
				<IconBox icon={CheckCircle2} variant="success" size="xl" />
				<Typography variant="h2">Mot de passe mis à jour !</Typography>
				<Typography variant="p" color="muted">
					Votre nouveau mot de passe est prêt. Redirection vers la connexion...
				</Typography>
			</PageWrapper>
		);
	}

	if (error) {
		return (
			<PageWrapper>
				<IconBox icon={X} variant="error" size="xl" />
				<Typography variant="h2">Lien invalide</Typography>
				<Typography variant="p" color="muted">
					{error}
				</Typography>
				<Button onClick={() => router.push("/login")} fullWidth>
					Retour à la connexion
				</Button>
			</PageWrapper>
		);
	}

	return (
		<div className="flex items-center justify-center min-h-screen bg-background">
			<Card className="w-full max-w-md">
				<CardContent className="space-y-5">
					<div className="text-center space-y-2">
						<Typography variant="h2">Nouveau mot de passe</Typography>
						<Typography variant="p" color="muted">
							Choisissez un mot de passe sécurisé pour votre compte Framly.
						</Typography>
					</div>

					<form onSubmit={handleReset} className="space-y-4">
						<FormField
							id="password"
							label="Nouveau mot de passe"
							error={passwordError}
						>
							<PasswordInput
								id="password"
								placeholder="Au moins 8 caractères"
								required
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								error={!!passwordError}
								className="h-11"
							/>

							{password && (
								<PasswordRequirements validation={passwordValidation} />
							)}
						</FormField>

						<Button
							type="submit"
							fullWidth
							loading={loading}
							disabled={!passwordValidation.isValid}
						>
							Mettre à jour le mot de passe
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
