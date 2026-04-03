"use client";

import type { InitialSignupValues } from "@framly/shared";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Separator } from "../ui/Separator";
import { Typography } from "../ui/Typography";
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

	return (
		<div className="space-y-4">
			<GoogleAuthButton />

			{mode === "login" ? (
				<LoginForm />
			) : (
				<SignUpForm initialValues={initialSignupValues} />
			)}

			<Separator>Ou</Separator>

			<Button
				variant="ghost"
				fullWidth
				onClick={() => setMode(mode === "login" ? "signup" : "login")}
			>
				{mode === "login"
					? "Pas encore de compte ? Inscrivez-vous"
					: "Déjà un compte ? Connectez-vous"}
			</Button>
		</div>
	);
}
