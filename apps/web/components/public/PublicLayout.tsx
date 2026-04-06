"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { Typography } from "../ui/Typography";

interface PublicLayoutProps {
	children: React.ReactNode;
	showBackButton?: boolean;
	backButtonText?: string;
	backButtonHref?: string;
	centerContent?: boolean;
	contentPadding?: "none" | "sm" | "md" | "lg";
	showFooter?: boolean;
	footerText?: string;
	className?: string;
	background?: "default" | "gradient" | "surface";
}

export function PublicLayout({
	children,
	showBackButton = true,
	backButtonText,
	backButtonHref = "/",
	centerContent = true,
	contentPadding = "md",
	showFooter = true,
	footerText,
	className,
	background = "gradient",
}: PublicLayoutProps) {
	const { copy } = useLanguage();
	const backgroundClass = {
		default: "bg-background",
		gradient:
			"bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.14),transparent_22%),radial-gradient(circle_at_top_right,hsl(var(--brand-strong)/0.12),transparent_20%),linear-gradient(180deg,hsl(var(--background)),hsl(var(--panel)))]",
		surface: "bg-surface",
	}[background];
	const resolvedBackButtonText =
		backButtonText ?? copy.app.publicLayout.backToSite;
	const resolvedFooterText =
		footerText ??
		`© ${new Date().getFullYear()} Framly. ${copy.footer.copyright}`;

	const paddingClass = {
		none: "px-0",
		sm: "px-4",
		md: "px-6",
		lg: "px-8",
	}[contentPadding];

	return (
		<div
			className={cn("min-h-screen flex flex-col text-foreground", backgroundClass, className)}
		>
			{/* Header */}
			{showBackButton && (
				<header className={cn("py-6", paddingClass)}>
					<Link href={backButtonHref}>
						<Button leftIcon={ArrowLeft} variant="ghost">
							{resolvedBackButtonText}
						</Button>
					</Link>
				</header>
			)}

			{/* Contenu principal */}
			<main
				className={cn(
					"flex-1",
					centerContent && "flex items-center justify-center",
					paddingClass,
					"pb-8",
				)}
			>
				<div className="w-full max-w-4xl">{children}</div>
			</main>

			{/* Footer */}
			{showFooter && (
				<footer className={cn("py-6 text-center", paddingClass)}>
					<Typography variant="sm" color="muted">
						{resolvedFooterText}
					</Typography>
				</footer>
			)}
		</div>
	);
}
