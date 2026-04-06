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
import { useLanguage } from "@/context/LanguageContext";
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
	const { copy } = useLanguage();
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
				? copy.auth.resetPassword.passwordRulesError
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
					errorDesc
						? decodeURIComponent(errorDesc)
						: `${copy.auth.resetPassword.errorPrefix} ${errorCode}`,
				);
			} else {
				setError(copy.auth.resetPassword.invalidLinkEmail);
			}
		} else {
			setError(copy.auth.resetPassword.invalidLinkExpired);
		}
	}, [copy.auth.resetPassword]);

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
			toast.success(copy.auth.resetPassword.updateSuccessToast);
			logout();
		} catch (error: unknown) {
			console.error(error);
			toast.error(copy.auth.resetPassword.updateErrorToast);
		} finally {
			setLoading(false);
		}
	};

	if (isCompleted) {
		return (
			<PageWrapper>
				<IconBox icon={CheckCircle2} variant="success" size="xl" />
				<Typography variant="h2">
					{copy.auth.resetPassword.successTitle}
				</Typography>
				<Typography variant="p" color="muted">
					{copy.auth.resetPassword.successDescription}
				</Typography>
			</PageWrapper>
		);
	}

	if (error) {
		return (
			<PageWrapper>
				<IconBox icon={X} variant="error" size="xl" />
				<Typography variant="h2">
					{copy.auth.resetPassword.invalidLinkTitle}
				</Typography>
				<Typography variant="p" color="muted">
					{error}
				</Typography>
				<Button onClick={() => router.push("/login")} fullWidth>
					{copy.auth.resetPassword.backToLogin}
				</Button>
			</PageWrapper>
		);
	}

	return (
		<div className="flex items-center justify-center min-h-screen bg-background">
			<Card className="w-full max-w-md">
				<CardContent className="space-y-5">
					<div className="text-center space-y-2">
						<Typography variant="h2">{copy.auth.resetPassword.title}</Typography>
						<Typography variant="p" color="muted">
							{copy.auth.resetPassword.description}
						</Typography>
					</div>

					<form onSubmit={handleReset} className="space-y-4">
						<FormField
							id="password"
							label={copy.auth.resetPassword.passwordLabel}
							error={passwordError}
						>
							<PasswordInput
								id="password"
								placeholder={copy.auth.resetPassword.passwordPlaceholder}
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
							{copy.auth.resetPassword.submit}
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
