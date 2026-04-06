"use client";

import { SUPPORTED_LANGUAGES } from "@framly/shared";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
	className?: string;
	compact?: boolean;
}

export function LanguageToggle({
	className,
	compact = false,
}: LanguageToggleProps) {
	const { language, setLanguage, isUpdatingLanguage, copy } = useLanguage();

	return (
		<div
			aria-label={copy.app.languageToggle.label}
			className={cn(
				"inline-flex items-center gap-1 rounded-xl border border-border bg-surface/70 p-1",
				className,
			)}
		>
			<Languages className={cn("text-muted-foreground", compact ? "h-3.5 w-3.5 ml-1" : "h-4 w-4 ml-1")} />
			{SUPPORTED_LANGUAGES.map((option) => {
				const isSelected = language === option;

				return (
					<Button
						key={option}
						type="button"
						size={compact ? "sm" : "default"}
						variant={isSelected ? "primary" : "ghost"}
						className={cn(
							"min-w-11 uppercase",
							compact ? "h-8 px-2 text-xs" : "h-9 px-3 text-xs",
						)}
						disabled={isUpdatingLanguage}
						onClick={() => void setLanguage(option)}
					>
						{option}
					</Button>
				);
			})}
		</div>
	);
}
