"use client";

import type { InitialSignupValues } from "@framly/shared";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/Dialog";
import { Brand } from "../ui/Brand";
import { AuthForm } from "./AuthForm";

export function AuthModal({
	open,
	defaultMode = "login",
	initialSignupValues,
	onOpenChange,
}: {
	open: boolean;
	defaultMode?: "login" | "signup";
	onOpenChange: (open: boolean) => void;
	initialSignupValues?: InitialSignupValues;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-105">
				<DialogHeader className="space-y-3">
					<DialogTitle className="text-center">
						<Brand />
					</DialogTitle>
					<DialogDescription className="text-center">
						Connectez-vous pour accéder à votre analyse complète.
					</DialogDescription>
				</DialogHeader>

				<AuthForm
					defaultMode={defaultMode}
					initialSignupValues={initialSignupValues}
				/>
			</DialogContent>
		</Dialog>
	);
}
