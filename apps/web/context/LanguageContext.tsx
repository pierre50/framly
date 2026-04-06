"use client";

import {
	DEFAULT_LANGUAGE,
	getWebCopy,
	type AppLanguage,
	STORAGE_KEYS,
	type UserProfile,
} from "@framly/shared";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { useUser } from "@/context/UserContext";

interface LanguageContextType {
	language: AppLanguage;
	copy: ReturnType<typeof getWebCopy>;
	setLanguage: (language: AppLanguage) => Promise<void>;
	isUpdatingLanguage: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function isAppLanguage(value: string | null | undefined): value is AppLanguage {
	return value === "fr" || value === "en";
}

function getStoredOrBrowserLanguage(): AppLanguage {
	if (typeof window === "undefined") return DEFAULT_LANGUAGE;

	const stored = localStorage.getItem(STORAGE_KEYS.PREFERRED_LANGUAGE);
	if (isAppLanguage(stored)) return stored;

	const browser = navigator.language.toLowerCase();
	return browser.startsWith("en") ? "en" : "fr";
}

function extractProfile(response: unknown): UserProfile | null {
	if (
		typeof response === "object" &&
		response !== null &&
		"data" in response &&
		typeof response.data === "object" &&
		response.data !== null
	) {
		return response.data as UserProfile;
	}

	return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
	const { profile, setProfile } = useUser();
	const [language, setLanguageState] = useState<AppLanguage>(DEFAULT_LANGUAGE);
	const [isUpdatingLanguage, setIsUpdatingLanguage] = useState(false);

	useEffect(() => {
		const nextLanguage = profile?.preferredLanguage ?? getStoredOrBrowserLanguage();
		setLanguageState(nextLanguage);
	}, [profile?.preferredLanguage]);

	useEffect(() => {
		if (typeof window !== "undefined") {
			localStorage.setItem(STORAGE_KEYS.PREFERRED_LANGUAGE, language);
		}

		document.documentElement.lang = language;
	}, [language]);

	const setLanguage = useCallback(
		async (nextLanguage: AppLanguage) => {
			const previousLanguage = language;
			setLanguageState(nextLanguage);

			if (!profile || profile.preferredLanguage === nextLanguage) {
				return;
			}

			setIsUpdatingLanguage(true);
			try {
				const response = await apiClient.patch("/profiles/me", {
					preferredLanguage: nextLanguage,
				});
				const updatedProfile = extractProfile(response);

				if (updatedProfile) {
					setProfile((current) =>
						current ? { ...current, ...updatedProfile } : updatedProfile,
					);
				}
			} catch (_error) {
				setLanguageState(previousLanguage);
				toast.error(getWebCopy(previousLanguage).app.languageToggle.updateError);
			} finally {
				setIsUpdatingLanguage(false);
			}
		},
		[language, profile, setProfile],
	);

	const value = useMemo<LanguageContextType>(
		() => ({
			language,
			copy: getWebCopy(language),
			setLanguage,
			isUpdatingLanguage,
		}),
		[language, setLanguage, isUpdatingLanguage],
	);

	return (
		<LanguageContext.Provider value={value}>
			{children}
		</LanguageContext.Provider>
	);
}

export function useLanguage() {
	const context = useContext(LanguageContext);
	if (!context) {
		throw new Error(
			getWebCopy(DEFAULT_LANGUAGE).app.context.language.providerError,
		);
	}

	return context;
}
