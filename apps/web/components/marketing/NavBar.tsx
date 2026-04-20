"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

export const Navbar = () => {
	const { copy } = useLanguage();
	const [isScrolled, setIsScrolled] = useState(false);
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const pathname = usePathname();
	const navLinks = copy.marketing.nav.links;

	useEffect(() => {
		const handleScroll = () => setIsScrolled(window.scrollY > 20);
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	// Ferme le menu au changement de route
	useEffect(() => {
		setIsMenuOpen(false);
	}, [pathname]);

	// Bloque le scroll body quand le menu est ouvert
	useEffect(() => {
		document.body.style.overflow = isMenuOpen ? "hidden" : "";
		return () => {
			document.body.style.overflow = "";
		};
	}, [isMenuOpen]);

	return (
		<>
			<header
				className={cn(
					"fixed top-0 left-0 right-0 z-50 transition-all duration-400 ease-out px-4",
					isScrolled || isMenuOpen
						? "border-b border-border/60 bg-panel/76 backdrop-blur-xl shadow-[0_18px_48px_-24px_rgba(0,0,0,0.55)] py-3"
						: "bg-transparent py-5",
				)}
			>
				<div className="max-w-7xl mx-auto flex justify-between items-center gap-4">
					<div className="flex items-center gap-5 lg:gap-8">
						<Link href="/">
							<Brand />
						</Link>

						<nav className="hidden md:flex gap-6 lg:gap-8">
							{navLinks.map((item) => {
								const isActive =
									pathname === item.href ||
									(!item.href.includes("#") &&
										pathname.startsWith(item.href));

								return (
									<Link key={item.name} href={item.href}>
										<Typography
											variant="p"
											className={cn(
												"text-sm font-semibold transition-colors duration-200 hover:text-primary",
												isActive
													? "text-primary"
													: isScrolled
														? "text-foreground/80"
														: "text-foreground/80",
											)}
										>
											{item.name}
										</Typography>
									</Link>
								);
							})}
						</nav>
					</div>

					<div className="flex items-center gap-2 sm:gap-3">
						{/* Desktop */}
						<div className="hidden md:flex items-center gap-3">
							<LanguageToggle compact />
							<Link href="/login">
								<Button
									variant="ghost"
									className={cn(
										"transition-all",
										!isScrolled
											? "text-foreground hover:bg-surface/60"
											: "text-foreground",
									)}
								>
									{copy.marketing.nav.login}
								</Button>
							</Link>
							<Link href="/login?mode=signup">
								<Button className="shadow-[0_18px_42px_-20px_hsl(var(--primary)/0.38)] transition-all duration-300 hover:shadow-[0_20px_48px_-18px_hsl(var(--primary)/0.44)]">
									{copy.marketing.nav.createProject}
								</Button>
							</Link>
						</div>

						{/* Hamburger */}
						<button
							className="md:hidden rounded-xl p-2 text-foreground transition-colors hover:bg-surface/70"
							onClick={() => setIsMenuOpen((v) => !v)}
							aria-label={copy.marketing.nav.menuAriaLabel}
						>
							{isMenuOpen ? <X size={22} /> : <Menu size={22} />}
						</button>
					</div>
				</div>
			</header>

			{/* Mobile drawer */}
			<div
				className={cn(
					"fixed inset-0 z-40 md:hidden transition-all duration-300",
					isMenuOpen ? "pointer-events-auto" : "pointer-events-none",
				)}
			>
				{/* Backdrop */}
				<div
					className={cn(
						"absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300",
						isMenuOpen ? "opacity-100" : "opacity-0",
					)}
					onClick={() => setIsMenuOpen(false)}
				/>

				{/* Panel */}
				<div
					className={cn(
						"absolute top-0 left-0 right-0 border-b border-border bg-panel/95 backdrop-blur-xl shadow-2xl transition-transform duration-300 ease-in-out px-6 pt-20 pb-8",
						isMenuOpen ? "translate-y-0" : "-translate-y-full",
					)}
				>
					<nav className="flex flex-col gap-1 mb-8">
						{navLinks.map((item) => {
							const isActive =
								pathname === item.href ||
								(!item.href.includes("#") &&
									pathname.startsWith(item.href));

							return (
								<Link
									key={item.name}
									href={item.href}
									className={cn(
										"px-4 py-3 rounded-xl text-base font-semibold transition-colors",
										isActive
											? "bg-brand-soft text-primary"
											: "text-foreground/80 hover:bg-surface hover:text-primary",
									)}
								>
									{item.name}
								</Link>
							);
						})}
					</nav>

					<div className="flex flex-col gap-3">
						<LanguageToggle />
						<Link href="/login" className="w-full">
							<Button variant="outline" className="w-full">
								{copy.marketing.nav.login}
							</Button>
						</Link>
						<Link href="/login?mode=signup" className="w-full">
							<Button className="w-full shadow-[0_18px_42px_-20px_hsl(var(--primary)/0.38)]">
								{copy.marketing.nav.createProject}
							</Button>
						</Link>
					</div>
				</div>
			</div>
		</>
	);
};
