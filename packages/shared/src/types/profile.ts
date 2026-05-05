import type { AppLanguage } from "../i18n/web.js";

export interface ProfileAudioTrack {
	id: string;
	userId: string;
	label: string;
	fileName: string;
	storagePath: string;
	mimeType: string;
	sizeBytes: number;
	durationSeconds: number | null;
	previewUrl: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface UserProfile {
	id: string;
	email?: string;
	firstName?: string;
	lastName?: string;
	phone?: string;
	avatarUrl?: string;
	role: "admin" | "user" | "guest";
	stripeCustomerId?: string;
	credits: number;
	preferredLanguage?: AppLanguage;
}
