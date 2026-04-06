"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { Brand } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

function LoginContent() {
	const { copy } = useLanguage();
	const router = useRouter();
	const searchParams = useSearchParams();

	const mode = (searchParams.get("mode") as "login" | "signup") || "login";
	const error = searchParams.get("error");

	return (
		<div className="w-full max-w-md">
			<Card>
				<CardHeader>
					<div className="flex flex-col items-center space-y-2">
						<Brand />
						{!error && (
							<Typography variant="p">
								{mode === "signup"
									? copy.auth.loginPage.signupIntro
									: copy.auth.loginPage.loginIntro}
							</Typography>
						)}
					</div>
				</CardHeader>
				<CardContent>
					{error ? (
						<div>
							<Typography variant="p" className="text-center">
								{error === "otp_expired"
									? copy.auth.loginPage.errors.otpExpired
									: error === "otp_invalid"
										? copy.auth.loginPage.errors.otpInvalid
										: error === "no_code"
											? copy.auth.loginPage.errors.noCode
											: `${copy.auth.loginPage.errors.fallbackPrefix} ${error}`}
							</Typography>
							{error === "otp_expired" && (
								<Button
									className="mt-4"
									fullWidth
									variant="primary"
									onClick={() => router.push("?mode=login")}
								>
									{copy.auth.loginPage.requestNewLink}
								</Button>
							)}
						</div>
					) : (
						<AuthForm defaultMode={mode} />
					)}
				</CardContent>
			</Card>
		</div>
	);
}

export default function LoginPage() {
	const { copy } = useLanguage();

	return (
		<div className="flex items-center justify-center">
			<Suspense fallback={<Typography variant="p">{copy.auth.loading}</Typography>}>
				<LoginContent />
			</Suspense>
		</div>
	);
}
