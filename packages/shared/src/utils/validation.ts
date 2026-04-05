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

export function isQuotaExhausted(
	planLimits: { maxAnalyses: number },
	analysesRemaining: number,
): boolean {
	return planLimits.maxAnalyses !== -1 && analysesRemaining <= 0;
}
