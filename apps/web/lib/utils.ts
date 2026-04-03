import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function getErrorMessage(
	error: unknown,
	fallback = "Une erreur est survenue",
): string {
	if (error instanceof Error) return error.message;
	return fallback;
}
