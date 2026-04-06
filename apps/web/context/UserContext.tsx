"use client";

import type { UserProfile } from "@framly/shared";
import { DEFAULT_LANGUAGE, getWebCopy, STORAGE_KEYS } from "@framly/shared";
import { useRouter } from "next/navigation";
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { apiClient } from "@/lib/api-client";

interface UserContextType {
	profile: UserProfile | null;
	credits: number;
	loading: boolean;
	setProfile: Dispatch<SetStateAction<UserProfile | null>>;
	refreshProfile: () => Promise<void>;
	login: (accessToken: string, refreshToken: string) => Promise<void>;
	logout: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
	const [profile, setProfile] = useState<UserProfile | null>(null);
	const [loading, setLoading] = useState(true);
	const isRefreshing = useRef(false);
	const router = useRouter();

	const credits = useMemo(() => profile?.credits ?? 0, [profile]);

	const logout = useCallback(() => {
		localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
		localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
		setProfile(null);
		router.push("/");
	}, [router]);

	const refreshProfile = useCallback(async () => {
		const token =
			typeof window !== "undefined"
				? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
				: null;

		if (!token) {
			setProfile(null);
			setLoading(false);
			return;
		}

		try {
			const res = await apiClient.get("/profiles/me");
			if (res?.data) {
				setProfile(res.data);
			} else {
				logout();
			}
		} catch (err) {
			console.error("Session invalide", err);
			logout();
		} finally {
			setLoading(false);
		}
	}, [logout]);

	const login = useCallback(
		async (accessToken: string, refreshToken: string) => {
			try {
				localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
				localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);

				const res = await apiClient.get("/profiles/me");
				if (res?.data) {
					setProfile(res.data);
				} else {
					logout();
					return;
				}

				router.push("/dashboard");
			} catch (error: unknown) {
				console.error("Login error:", error);
				logout();
				throw error;
			}
		},
		[router, logout],
	);

	const safeRefresh = async () => {
		if (isRefreshing.current) return;
		isRefreshing.current = true;
		try {
			await refreshProfile();
		} finally {
			isRefreshing.current = false;
		}
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: triggered once on mount
	useEffect(() => {
		if (!profile) safeRefresh();

		const handleStorageChange = (e: StorageEvent) => {
			if (e.key === STORAGE_KEYS.ACCESS_TOKEN) {
				if (e.newValue) {
					safeRefresh();
				} else {
					setProfile(null);
				}
			}
		};

		window.addEventListener("storage", handleStorageChange);
		return () => window.removeEventListener("storage", handleStorageChange);
	}, []);

	return (
		<UserContext.Provider
			value={{
				profile,
				credits,
				loading,
				setProfile,
				refreshProfile,
				login,
				logout,
			}}
		>
			{children}
		</UserContext.Provider>
	);
}

export function useUser() {
	const context = useContext(UserContext);
	if (!context) {
		throw new Error(getWebCopy(DEFAULT_LANGUAGE).app.context.user.providerError);
	}
	return context;
}
