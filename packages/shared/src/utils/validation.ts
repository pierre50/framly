import type { AppLanguage } from "../i18n/web.js";
import { getWebCopy } from "../i18n/web.js";
import type { ProjectLanguage, SceneDurationOption } from "../types/video.js";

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
 * Type definitions
 */
export interface SignUpInput {
	email: string;
	password: string;
	firstName: string;
	lastName: string;
}

export type InitialSignupValues = Partial<Pick<SignUpInput, "email" | "firstName" | "lastName">>;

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

export function getValidationMessages(language: AppLanguage) {
	return getWebCopy(language).auth.validation;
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

const NARRATION_CHARACTERS_PER_SECOND: Record<ProjectLanguage, number> = {
	// Keep a stricter editorial estimate here so the UI blocks obviously overlong
	// narrations before they get trimmed during final assembly.
	fr: 13,
	en: 12,
};

export interface NarrationDurationValidationInput {
	narration: string;
	duration: SceneDurationOption;
	language?: ProjectLanguage;
}

export interface NarrationDurationValidationResult {
	normalizedNarration: string;
	characterCount: number;
	maxCharacterCount: number;
	remainingCharacters: number;
	overflowCharacters: number;
	isTooLong: boolean;
}

export function normalizeNarrationForTiming(narration: string): string {
	return narration.replace(/\s+/g, " ").trim();
}

export function countNarrationTimingCharacters(narration: string): number {
	return normalizeNarrationForTiming(narration).length;
}

export function getNarrationCharacterLimit(
	duration: SceneDurationOption,
	language: ProjectLanguage = "fr",
): number {
	return Math.max(
		1,
		Math.floor(duration * NARRATION_CHARACTERS_PER_SECOND[language]),
	);
}

export function getNarrationDurationValidation(
	input: NarrationDurationValidationInput,
): NarrationDurationValidationResult {
	const normalizedNarration = normalizeNarrationForTiming(input.narration);
	const characterCount = normalizedNarration.length;
	const maxCharacterCount = getNarrationCharacterLimit(
		input.duration,
		input.language ?? "fr",
	);
	const remainingCharacters = maxCharacterCount - characterCount;

	return {
		normalizedNarration,
		characterCount,
		maxCharacterCount,
		remainingCharacters,
		overflowCharacters: Math.max(-remainingCharacters, 0),
		isTooLong: remainingCharacters < 0,
	};
}
