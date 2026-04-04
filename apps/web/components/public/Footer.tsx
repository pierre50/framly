"use client";

import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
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
	// Liens par défaut selon le variant
	const defaultNavigationLinks: Record<
		"marketing" | "dashboard",
		FooterLink[]
	> = {
		marketing: [
			{ label: "Fonctionnalites", href: "/#features" },
			{ label: "Tarifs", href: "/pricing" },
			{ label: "Contact", href: "/contact" },
		],
		dashboard: [
			{ label: "Dashboard", href: "/dashboard" },
			{ label: "Paramètres", href: "/settings" },
			{ label: "Aide", href: "/support" },
		],
	};

	// Liens légaux communs - FAQ en premier
	const defaultLegalLinks: FooterLink[] = [
		{ label: "FAQ", href: "/faq" },
		{ label: "Confidentialité", href: "/privacy" },
		{ label: "CGU / CGV", href: "/terms" },
		{ label: "Mentions Légales", href: "/mentions" },
	];

	// Copyright par défaut
	const defaultCopyright: string = `© ${new Date().getFullYear()} Framly. Tous droits réservés.`;

	// Utiliser les props ou les valeurs par défaut
	const navLinks = navigationLinks || defaultNavigationLinks[variant];
	const legLinks = legalLinks || defaultLegalLinks;
	const copyText = copyright || defaultCopyright;

	return (
		<footer
			className={cn(
				"border-t border-border bg-panel/70 py-16 text-foreground backdrop-blur-sm",
				className,
			)}
		>
			<div className="max-w-6xl mx-auto px-6">
				{/* Grille principale */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
					{/* Logo & Description */}
					<div className="col-span-1 md:col-span-2 space-y-1">
						<Brand />
						<Typography variant="sm" color="muted" className="max-w-xs">
							{variant === "marketing"
								? "Le studio qui transforme une idee en video courte avec scenes, voix off, images et assemblage final."
								: "Votre espace de creation pour generer, suivre et finaliser vos videos courtes par IA."}
						</Typography>
					</div>

					{/* Navigation */}
					<div className="flex flex-col gap-4">
						<Typography variant="sm" bold>
							{variant === "marketing" ? "Produit" : "Navigation"}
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
									className="transition-colors hover:text-foreground"
								>
									{link.label}
								</Typography>
							</Link>
						))}
					</div>

					{/* Légal */}
					<div className="flex flex-col gap-4">
						<Typography variant="sm" bold>
							Ressources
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
									className="transition-colors hover:text-foreground"
								>
									{link.label}
								</Typography>
							</Link>
						))}
					</div>
				</div>

				{/* Copyright */}
				<div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-8 md:flex-row">
					<Typography variant="sm" color="muted">
						{copyText}
					</Typography>

					{variant === "dashboard" && (
						<Typography variant="sm" color="muted">
							Connecté à votre espace professionnel
						</Typography>
					)}
				</div>
			</div>
		</footer>
	);
}
