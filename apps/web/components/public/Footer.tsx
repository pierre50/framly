"use client";

import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { Typography } from "../ui/Typography";

interface FooterLink {
	label: string;
	href: string;
	target?: "_blank" | "_self";
}

interface FooterProps {
	variant?: "marketing" | "dashboard";
	description?: string;
	navigationLinks?: FooterLink[];
	legalLinks?: FooterLink[];
	copyright?: string;
	className?: string;
}

export function Footer({
	variant = "marketing",
	navigationLinks,
	legalLinks,
	copyright,
	className,
}: FooterProps) {
	const { copy } = useLanguage();

	// Liens par défaut selon le variant
	const defaultNavigationLinks: Record<
		"marketing" | "dashboard",
		FooterLink[]
	> = {
		marketing: [...copy.footer.navigation.marketing],
		dashboard: [...copy.footer.navigation.dashboard],
	};

	// Liens légaux communs - FAQ en premier
	const defaultLegalLinks: FooterLink[] = [...copy.footer.legal];

	// Copyright par défaut
	const defaultCopyright: string = `© ${new Date().getFullYear()} Framly. ${copy.footer.copyright}`;

	// Utiliser les props ou les valeurs par défaut
	const navLinks = navigationLinks || defaultNavigationLinks[variant];
	const legLinks = legalLinks || defaultLegalLinks;
	const copyText = copyright || defaultCopyright;

	return (
		<footer
			className={cn(
				"border-t border-border bg-panel/70 py-14 text-foreground backdrop-blur-sm md:py-16",
				className,
			)}
		>
			<div className="max-w-6xl mx-auto px-6">
				{/* Grille principale */}
				<div className="grid grid-cols-1 gap-10 mb-10 md:grid-cols-[1.4fr_0.8fr_0.8fr] md:gap-8 lg:gap-12 md:mb-12">
					{/* Logo & Description */}
					<div className="col-span-1 space-y-2">
						<Brand />
						<Typography variant="sm" color="muted" className="max-w-xs">
							{variant === "marketing"
								? copy.footer.descriptions.marketing
								: copy.footer.descriptions.dashboard}
						</Typography>
					</div>

					{/* Navigation */}
					<div className="flex flex-col gap-4">
						<Typography variant="sm" bold>
							{variant === "marketing"
								? copy.footer.titles.marketing
								: copy.footer.titles.dashboard}
						</Typography>
						{navLinks.map((link) => (
							<Link
								key={link.href}
								href={link.href}
								target={link.target || "_self"}
								rel={
									link.target === "_blank" ? "noopener noreferrer" : undefined
								}
							>
								<Typography
									variant="sm"
									color="muted"
									className="transition-colors duration-200 hover:text-foreground"
								>
									{link.label}
								</Typography>
							</Link>
						))}
					</div>

					{/* Légal */}
					<div className="flex flex-col gap-4">
						<Typography variant="sm" bold>
							{copy.footer.titles.resources}
						</Typography>
						{legLinks.map((link) => (
							<Link
								key={link.href}
								href={link.href}
								target={link.target || "_self"}
								rel={
									link.target === "_blank" ? "noopener noreferrer" : undefined
								}
							>
								<Typography
									variant="sm"
									color="muted"
									className="transition-colors duration-200 hover:text-foreground"
								>
									{link.label}
								</Typography>
							</Link>
						))}
					</div>
				</div>
			</div>

			<div className="mx-auto mt-2 h-px w-full bg-border/70" />

			<div className="max-w-6xl mx-auto px-6">
				{/* Copyright */}
				<div className="flex flex-col items-center justify-between gap-4 pt-8 md:flex-row">
					<Typography variant="sm" color="muted">
						{copyText}
					</Typography>

					{variant === "dashboard" && (
						<Typography variant="sm" color="muted">
							{copy.footer.dashboardStatus}
						</Typography>
					)}
				</div>
			</div>
		</footer>
	);
}
