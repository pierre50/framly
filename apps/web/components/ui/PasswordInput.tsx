"use client";

import { Eye, EyeOff } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/Button";
import { Input, type InputProps } from "@/components/ui/Input"; // On importe tes propres InputProps
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

export interface PasswordInputProps extends InputProps {}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
	({ className, error, ...props }, ref) => {
		const { copy } = useLanguage();
		const [showPassword, setShowPassword] = React.useState(false);

		return (
			<div className="relative">
				<Input
					type={showPassword ? "text" : "password"}
					className={cn(className)}
					error={error}
					ref={ref}
					{...props}
				/>
				<Button
					type="button"
					variant="ghost"
					className={cn(
						"absolute right-0 top-1/2 -translate-y-1/2 h-8 px-3 hover:bg-transparent transition-colors",
						error ? "text-destructive" : "text-muted-foreground",
					)}
					onClick={() => setShowPassword((prev) => !prev)}
					aria-label={
						showPassword
							? copy.app.ui.passwordInput.hide
							: copy.app.ui.passwordInput.show
					}
				>
					{showPassword ? (
						<EyeOff className="h-4 w-4" />
					) : (
						<Eye className="h-4 w-4" />
					)}
				</Button>
			</div>
		);
	},
);
PasswordInput.displayName = "PasswordInput";

export { PasswordInput };
