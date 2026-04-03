"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/ui/Brand";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
	{ name: "Comment ça marche", href: "/#how-it-works" },
	{ name: "Tarifs", href: "/pricing" },
	{ name: "Contact", href: "/contact" },
];

export const Navbar = () => {
	const [isScrolled, setIsScrolled] = useState(false);
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const pathname = usePathname();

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
					"fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out px-4",
					isScrolled || isMenuOpen
						? "bg-white/70 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] py-3"
						: "bg-transparent py-5",
				)}
			>
				<div className="max-w-7xl mx-auto flex justify-between items-center">
					<div className="flex items-center gap-8">
						<Link href="/">
							<Brand />
						</Link>

						<nav className="hidden md:flex gap-8">
							{NAV_LINKS.map((item) => {
								const isActive =
									pathname === item.href ||
									(item.href !== "/" &&
										!item.href.includes("#") &&
										pathname.startsWith(item.href));

								return (
									<Link key={item.name} href={item.href}>
										<Typography
											variant="p"
											className={cn(
												"text-sm font-semibold transition-colors hover:text-primary",
												isActive
													? "text-primary"
													: isScrolled
														? "text-slate-600"
														: "",
											)}
										>
											{item.name}
										</Typography>
									</Link>
								);
							})}
						</nav>
					</div>

					<div className="flex items-center gap-3">
						{/* Desktop */}
						<div className="hidden md:flex items-center gap-3">
							<Link href="/login">
								<Button
									variant="ghost"
									className={cn(
										"transition-all",
										!isScrolled ? "hover:bg-white/40 text-slate-900" : "",
									)}
								>
									Connexion
								</Button>
							</Link>
							<Link href="/login?mode=signup">
								<Button className="shadow-xl shadow-primary/25 hover:shadow-primary/40 transition-all duration-300">
									Démarrer gratuitement
								</Button>
							</Link>
						</div>

						{/* Hamburger */}
						<button
							className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
							onClick={() => setIsMenuOpen((v) => !v)}
							aria-label="Menu"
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
						"absolute top-0 left-0 right-0 bg-white/95 backdrop-blur-xl shadow-xl transition-transform duration-300 ease-in-out pt-20 pb-8 px-6",
						isMenuOpen ? "translate-y-0" : "-translate-y-full",
					)}
				>
					<nav className="flex flex-col gap-1 mb-8">
						{NAV_LINKS.map((item) => {
							const isActive =
								pathname === item.href ||
								(item.href !== "/" &&
									!item.href.includes("#") &&
									pathname.startsWith(item.href));

							return (
								<Link
									key={item.name}
									href={item.href}
									className={cn(
										"px-4 py-3 rounded-xl text-base font-semibold transition-colors",
										isActive
											? "text-primary bg-primary/5"
											: "text-slate-700 hover:bg-slate-50 hover:text-primary",
									)}
								>
									{item.name}
								</Link>
							);
						})}
					</nav>

					<div className="flex flex-col gap-3">
						<Link href="/login" className="w-full">
							<Button variant="outline" className="w-full">
								Connexion
							</Button>
						</Link>
						<Link href="/login?mode=signup" className="w-full">
							<Button className="w-full shadow-xl shadow-primary/25">
								Démarrer gratuitement
							</Button>
						</Link>
					</div>
				</div>
			</div>
		</>
	);
};
