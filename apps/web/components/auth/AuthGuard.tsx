"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { Typography } from "../ui/Typography";

export function AuthGuard({ children }: { children: React.ReactNode }) {
	const { copy } = useLanguage();
	const { profile, loading } = useUser();
	const router = useRouter();
	const pathname = usePathname();
	const [mounted, setMounted] = useState(false);

	const protectedPages = ["/dashboard", "/projects", "/settings", "/support"];

	const authPages = ["/login", "/auth"];

	const isProtected = protectedPages.some((page) => pathname.startsWith(page));
	const isAuth = authPages.some((page) => pathname.startsWith(page));
	const shouldBlockRender = isProtected || isAuth;

	useEffect(() => {
		setMounted(true);

		if (!loading && mounted) {
			if (profile && (isAuth || pathname === "/")) {
				router.replace("/dashboard");
				return;
			}

			if (!profile && isProtected) {
				router.replace("/login");
				return;
			}
		}
	}, [profile, loading, pathname, router, isAuth, isProtected, mounted]);

	if (shouldBlockRender && (!mounted || loading)) {
		return (
			<div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-background">
				<Loader2
					className="h-8 w-8 animate-spin text-primary"
					suppressHydrationWarning
				/>
				<Typography variant="p">{copy.auth.guard.checkingAccess}</Typography>
			</div>
		);
	}

	return <>{children}</>;
}
