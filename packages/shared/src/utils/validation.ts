import type { PlanLimits } from "../constants/pricing.js";
import { MAX_SIZE_BYTES, MAX_SIZE_MB } from "../constants/storage.js";
import type { ComparisonAnalysis } from "../types/analysis/comparison";
import type { QuoteAnalysis } from "../types/analysis/quote";
import type { SimulationAnalysis } from "../types/analysis/simulation";
import type { ProjectAnalysis, ProjectFile } from "../types/project";
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = [
	"application/pdf",
	"image/png",
	"image/jpeg",
	"image/webp",
];

export const safe = <T>(v: T | undefined | null, fallback: T): T =>
	v === undefined || v === null ? fallback : v;

export interface ValidationResult {
	isValid: boolean;
	error?: string;
}

interface MinimalFile {
	name: string;
	size: number;
	type: string;
}

export function validateProjectFile(
	file: MinimalFile,
	existingFiles: ProjectFile[],
	constraints: {
		allowedMode?: "images" | "pdfs" | "all";
		activeGroupId?: string | null;
		planLimits: PlanLimits;
	},
): ValidationResult {
	if (constraints.activeGroupId) {
		const filesInGroup = existingFiles.filter(
			(f) => f.groupId === constraints.activeGroupId,
		);
		const maxFiles = constraints.planLimits.maxFilesPerAnalysis;
		if (maxFiles !== -1 && filesInGroup.length >= maxFiles) {
			return {
				isValid: false,
				error: `Limite de ${maxFiles} fichiers atteinte pour cette analyse.`,
			};
		}
	}

	const isDuplicate = existingFiles.some(
		(f) => f.name === file.name && f.size === file.size,
	);

	if (isDuplicate) {
		return { isValid: false, error: "Ce document est déjà présent." };
	}

	if (file.size > MAX_FILE_SIZE) {
		return { isValid: false, error: "Fichier trop lourd (max 10 Mo)." };
	}

	if (!ALLOWED_MIME_TYPES.includes(file.type)) {
		return { isValid: false, error: "Format non supporté." };
	}

	if (constraints.allowedMode === "images" && !file.type.startsWith("image/")) {
		return {
			isValid: false,
			error: "Désolé, je n'accepte que des images pour cette étape.",
		};
	}
	if (constraints.allowedMode === "pdfs" && file.type !== "application/pdf") {
		return {
			isValid: false,
			error: "Veuillez envoyer un document au format PDF.",
		};
	}

	return { isValid: true };
}

/**
 * Shared Validation Rules
 * Used by both frontend and backend
 */

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;

export const PASSWORD_RULES = {
	minLength: PASSWORD_MIN_LENGTH,
	hasUppercase: /[A-Z]/,
	hasLowercase: /[a-z]/,
	hasNumber: /\d/,
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validation Error Messages
 */
export const VALIDATION_MESSAGES = {
	password: {
		minLength: `Minimum ${PASSWORD_MIN_LENGTH} caractères requis`,
		uppercase: "Au moins 1 majuscule requise",
		lowercase: "Au moins 1 minuscule requise",
		number: "Au moins 1 chiffre requis",
	},
	email: {
		invalid: "Email invalide",
		required: "Email requis",
		alias: "Les alias email (avec +) ne sont pas acceptés.",
	},
	firstName: {
		required: "Prénom requis",
	},
	lastName: {
		required: "Nom requis",
	},
	region: {
		required: "Région requise",
	},
	zipCode: {
		required: "Code postal requis",
	},
};

/**
 * Type definitions
 */
export interface SignUpInput {
	email: string;
	password: string;
	firstName: string;
	lastName: string;
	country?: string;
	region: string;
	zipCode: string;
}

export interface SignInInput {
	email: string;
	password: string;
}

export interface ResetPasswordInput {
	password: string;
}

export interface ForgotPasswordInput {
	email: string;
}

/**
 * Frontend validation helper
 */
export interface PasswordValidationResult {
	isValid: boolean;
	hasMinLength: boolean;
	hasUppercase: boolean;
	hasLowercase: boolean;
	hasNumber: boolean;
}

export const validatePasswordFrontend = (
	password: string,
): PasswordValidationResult => {
	const hasMinLength = password.length >= PASSWORD_MIN_LENGTH;
	const hasUppercase = PASSWORD_RULES.hasUppercase.test(password);
	const hasLowercase = PASSWORD_RULES.hasLowercase.test(password);
	const hasNumber = PASSWORD_RULES.hasNumber.test(password);

	return {
		isValid: hasMinLength && hasUppercase && hasLowercase && hasNumber,
		hasMinLength,
		hasUppercase,
		hasLowercase,
		hasNumber,
	};
};

export function validateDevisFile(file: {
	name: string;
	size: number;
	type: string;
}): ValidationResult {
	if (file.type !== "application/pdf") {
		return {
			isValid: false,
			error: `"${file.name}" ignoré : seuls les PDFs sont acceptés`,
		};
	}
	if (file.size > MAX_SIZE_BYTES) {
		return {
			isValid: false,
			error: `"${file.name}" ignoré : taille maximale ${MAX_SIZE_MB} Mo`,
		};
	}
	return { isValid: true };
}

export function isQuotaExhausted(
	planLimits: { maxAnalyses: number },
	analysesRemaining: number,
): boolean {
	return planLimits.maxAnalyses !== -1 && analysesRemaining <= 0;
}

export function isSimulation(
	analysis: ProjectAnalysis,
): analysis is ProjectAnalysis<SimulationAnalysis.Data> {
	return analysis.type === "simulation";
}

export function isQuoteAnalysis(
	analysis: ProjectAnalysis,
): analysis is ProjectAnalysis<QuoteAnalysis.Data> {
	return analysis.type === "quote_analysis";
}

export function isComparison(
	analysis: ProjectAnalysis,
): analysis is ProjectAnalysis<ComparisonAnalysis.Data> {
	return analysis.type === "comparison";
}
