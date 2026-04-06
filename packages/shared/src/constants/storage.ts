export const STORAGE_KEYS = {
	ACCESS_TOKEN: "supabase.access_token",
	REFRESH_TOKEN: "supabase.refresh_token",
	SESSION_ID: "framly.session_id",
	PREFERRED_LANGUAGE: "framly.preferred_language",
	TEMP_PROJECT_ID: "framly.temp_project_id",
	TEMP_REDIRECT_SUFFIX: "framly.temp_redirect_suffix",
	TEMP_DEVIS_FILE_IDS: "framly.temp_devis_file_ids",
} as const;

export const APP_CONFIG = {
	IS_BETA: false,
	SUPPORT_EMAIL: "contact@framly.fr",
} as const;

export const MAX_FILES = 3;
export const MAX_SIZE_MB = 10;
export const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
