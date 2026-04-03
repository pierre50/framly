"use client";

import type { PasswordValidationResult } from "@framly/shared";
import { Check, X } from "lucide-react";

interface PasswordRequirementsProps {
	validation: PasswordValidationResult;
}

export function PasswordRequirements({
	validation,
}: PasswordRequirementsProps) {
	return (
		<div className="mt-3 space-y-2 p-3 bg-slate-50 rounded-(--radius)">
			<PasswordRequirement
				met={validation.hasMinLength}
				label="Au moins 8 caractères"
			/>
			<PasswordRequirement
				met={validation.hasUppercase}
				label="Au moins 1 majuscule (A-Z)"
			/>
			<PasswordRequirement
				met={validation.hasLowercase}
				label="Au moins 1 minuscule (a-z)"
			/>
			<PasswordRequirement
				met={validation.hasNumber}
				label="Au moins 1 chiffre (0-9)"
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
			<span className={met ? "text-foreground" : "text-muted-foreground"}>
				{label}
			</span>
		</div>
	);
}
