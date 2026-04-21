"use client";

import { STORAGE_KEYS } from "@framly/shared";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

export default function AuthSessionPage() {
	const router = useRouter();
	const { copy } = useLanguage();
	const { login } = useUser();
	const hasRun = useRef(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll needs to trigger whenever messages array updates
	useEffect(() => {
		if (hasRun.current) return;
		hasRun.current = true;

		const handleAuthCallback = async () => {
			const searchParams = new URLSearchParams(window.location.search);
			const code = searchParams.get("code");

			if (code) {
				try {
					const { data } = await apiClient.post("/auth/google/callback", {
						code,
					});

					if (data.session) {
						login(data.session.accessToken, data.session.refreshToken);
						return;
					}
				} catch (error) {
					console.error("Google Auth Error:", error);
					toast.error(copy.auth.session.googleFailed);
					router.push("/login?error=google_failed");
					return;
				}
				return;
			}

			const hash = window.location.hash.substring(1);
			const params = new URLSearchParams(hash);

			const accessToken = params.get("access_token");
			const refreshToken = params.get("refresh_token");
			const type = params.get("type");
			const errorCode = params.get("error_code");
			const error = params.get("error");

			if (errorCode === "otp_expired") {
				toast.error(copy.auth.session.otpExpired);
				router.push("/login?error=otp_expired");
				return;
			}

			if (errorCode === "otp_invalid") {
				toast.error(copy.auth.session.otpInvalid);
				router.push("/login?error=otp_invalid");
				return;
			}

			if (error) {
				toast.error(copy.auth.session.authFailed);
				router.push("/login?error=auth_failed");
				return;
			}

			if (type === "recovery" && accessToken) {
				router.push(`/auth/reset-password#access_token=${accessToken}`);
				return;
			}

			if (type === "signup" && accessToken && refreshToken) {
				login(accessToken, refreshToken);
				window.location.replace("/dashboard");
				return;
			}

			if (!accessToken || !refreshToken) {
				window.location.replace("/login?error=session_invalid");
				return;
			}

			localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
			localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);

			const projectId = localStorage.getItem(STORAGE_KEYS.TEMP_PROJECT_ID);

			if (projectId) {
				try {
					const result = await apiClient.post(
						"/projects/migrate-from-session",
						{
							projectId,
						},
					);
					if (result.data.id) {
						const suffix =
							localStorage.getItem(STORAGE_KEYS.TEMP_REDIRECT_SUFFIX) ?? "";
						localStorage.removeItem(STORAGE_KEYS.TEMP_PROJECT_ID);
						localStorage.removeItem(STORAGE_KEYS.TEMP_REDIRECT_SUFFIX);
						localStorage.removeItem(STORAGE_KEYS.TEMP_DEVIS_FILE_IDS);
						window.location.replace(`/projects/${result.data.id}${suffix}`);
						return;
					}
				} catch (error) {
					console.warn("Migration failed:", error);
				}

				localStorage.removeItem(STORAGE_KEYS.TEMP_PROJECT_ID);
				localStorage.removeItem(STORAGE_KEYS.TEMP_REDIRECT_SUFFIX);
				localStorage.removeItem(STORAGE_KEYS.TEMP_DEVIS_FILE_IDS);
			}

			window.location.replace("/dashboard");
		};

		handleAuthCallback();
	}, [copy.auth.session, login, router]);

	return (
		<div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background">
			<Loader2
				className="h-8 w-8 animate-spin text-primary"
				suppressHydrationWarning
			/>
			<Typography variant="p">{copy.auth.session.finalizing}</Typography>
		</div>
	);
}
