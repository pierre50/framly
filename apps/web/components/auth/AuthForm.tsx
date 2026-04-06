"use client";

import { type InitialSignupValues } from "@framly/shared";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { Separator } from "../ui/Separator";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { LoginForm } from "./LoginForm";
import { SignUpForm } from "./SignupForm";

interface AuthFormProps {
	defaultMode?: "login" | "signup";
	initialSignupValues?: InitialSignupValues;
}
export function AuthForm({
	initialSignupValues,
	defaultMode = "login",
}: AuthFormProps) {
	const [mode, setMode] = useState<"login" | "signup">(defaultMode);
	const { copy } = useLanguage();

	return (
		<div className="space-y-4">
			<GoogleAuthButton />

			{mode === "login" ? (
				<LoginForm />
			) : (
				<SignUpForm initialValues={initialSignupValues} />
			)}

			<Separator>{copy.auth.authForm.or}</Separator>

			<Button
				variant="ghost"
				fullWidth
				onClick={() => setMode(mode === "login" ? "signup" : "login")}
			>
				{mode === "login"
					? copy.auth.authForm.noAccount
					: copy.auth.authForm.hasAccount}
			</Button>
		</div>
	);
}
