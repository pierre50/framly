export const STORAGE_KEYS = {
	ACCESS_TOKEN: "supabase.access_token",
	REFRESH_TOKEN: "supabase.refresh_token",
} as const;

export const APP_CONFIG = {
	IS_BETA: false,
	BETA_MESSAGE:
		"Framly est en phase bêta. Les fonctionnalités et tarifs peuvent changer.",
	SUPPORT_EMAIL: "contact@framly.fr",
} as const;

export const MAX_FILES = 3;
export const MAX_SIZE_MB = 10;
export const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
