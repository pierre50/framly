"use client";

import type { PasswordValidationResult } from "@framly/shared";
import { Check, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface PasswordRequirementsProps {
	validation: PasswordValidationResult;
}

export function PasswordRequirements({
	validation,
}: PasswordRequirementsProps) {
	const { copy } = useLanguage();

	return (
		<div className="mt-3 space-y-2 rounded-(--radius) border border-border bg-card/80 p-3 text-card-foreground shadow-sm backdrop-blur-sm">
			<PasswordRequirement
				met={validation.hasMinLength}
				label={copy.auth.passwordRequirements.minLength}
			/>
			<PasswordRequirement
				met={validation.hasUppercase}
				label={copy.auth.passwordRequirements.uppercase}
			/>
			<PasswordRequirement
				met={validation.hasLowercase}
				label={copy.auth.passwordRequirements.lowercase}
			/>
			<PasswordRequirement
				met={validation.hasNumber}
				label={copy.auth.passwordRequirements.number}
			/>
		</div>
	);
}

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
	return (
		<div className="flex items-center gap-2">
			{met ? (
				<Check className="h-4 w-4 text-success shrink-0" />
			) : (
				<X className="h-4 w-4 text-muted-foreground shrink-0" />
			)}
			<span className={met ? "text-foreground text-sm" : "text-muted-foreground text-sm"}>
				{label}
			</span>
		</div>
	);
}
