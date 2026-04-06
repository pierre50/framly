"use client";

import { Search, X } from "lucide-react";
import * as React from "react";
import { Input } from "@/components/ui/Input";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface SearchInputProps
	extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
	onClear?: () => void;
	size?: "default" | "sm" | "lg" | null;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
	({ className, value, onChange, onClear, ...props }, ref) => {
		const { copy } = useLanguage();
		const hasValue = value && value.toString().length > 0;

		const handleClear = () => {
			if (onClear) {
				onClear();
			}
		};

		return (
			<div className="relative w-full group">
				{/* Icône de recherche à gauche */}
				<Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4 transition-colors group-focus-within:text-primary" />

				<Input
					{...props}
					ref={ref}
					value={value}
					onChange={onChange}
					className={cn(
						"pl-12 pr-10 transition-all",
						className,
					)}
				/>

				{/* Bouton Clear à droite - Visible uniquement si value existe */}
				{hasValue && (
					<button
						type="button"
						onClick={handleClear}
						className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
						aria-label={copy.app.ui.searchInput.clear}
					>
						<X className="h-4 w-4" />
					</button>
				)}
			</div>
		);
	},
);

SearchInput.displayName = "SearchInput";
