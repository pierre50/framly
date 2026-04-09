"use client";

import { SUPPORTED_LANGUAGES } from "@framly/shared";
import { Check, Languages } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { Typography } from "./Typography";

interface LanguageToggleProps {
	className?: string;
	compact?: boolean;
}

export function LanguageToggle({
	className,
	compact = false,
}: LanguageToggleProps) {
	const { language, setLanguage, isUpdatingLanguage, copy } = useLanguage();

	if (compact) {
		return (
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className={cn("h-8 w-8 rounded-xl", className)}
						aria-label={copy.app.languageToggle.label}
						disabled={isUpdatingLanguage}
					>
						<Languages className="h-4 w-4 text-muted-foreground" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="center"
					side="right"
					className="min-w-36"
				>
					{SUPPORTED_LANGUAGES.map((option) => {
						const isSelected = language === option;

						return (
							<DropdownMenuItem
								key={option}
								disabled={isUpdatingLanguage || isSelected}
								onClick={() => void setLanguage(option)}
								className="justify-between"
							>
								<Typography variant="sm">
									{copy.app.languageToggle.options[option]}
								</Typography>
								{isSelected ? <Check className="h-4 w-4 text-primary" /> : null}
							</DropdownMenuItem>
						);
					})}
				</DropdownMenuContent>
			</DropdownMenu>
		);
	}

	return (
		<div
			aria-label={copy.app.languageToggle.label}
			className={cn(
				"inline-flex items-center gap-1 rounded-xl border border-border bg-surface/70 p-1",
				className,
			)}
		>
			<Languages className="ml-1 h-4 w-4 text-muted-foreground" />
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
