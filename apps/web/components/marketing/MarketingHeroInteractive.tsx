"use client";

import { BookOpen, Clapperboard, Sparkles, Sword, Wand2 } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";

const TEMPLATE_CARDS = [
	{
		title: "Educatif",
		description: "Pour l'histoire, la science et les formats explains.",
		icon: BookOpen,
	},
	{
		title: "Cinema",
		description: "Pour les recits plus dramatiques et immersifs.",
		icon: Clapperboard,
	},
	{
		title: "Anime",
		description: "Pour les univers pop culture et gaming.",
		icon: Sword,
	},
];

const WORKFLOW_STEPS = [
	"Vous decrivez l'idee",
	"Framly construit les scenes",
	"Le studio genere la video finale",
];

export function MarketingHeroInteractive() {
	return (
		<div className="w-full max-w-5xl animate-in fade-in zoom-in-95 duration-500">
			<div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
				<div className="rounded-[2rem] border border-border bg-surface/85 p-6 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.7)] backdrop-blur-sm sm:p-8">
					<div className="flex flex-wrap items-center gap-3">
						<Badge variant="primaryGlass" className="rounded-full">
							Studio video IA
						</Badge>
						<Badge variant="outline" className="rounded-full">
							Vertical 9:16
						</Badge>
						<Badge variant="outline" className="rounded-full">
							3 a 7 scenes
						</Badge>
					</div>

					<div className="mt-6 space-y-4">
						<Typography variant="h3">
							Un seul prompt pour lancer tout le workflow
						</Typography>
						<Typography color="muted" className="max-w-2xl">
							Choisissez un style, un personnage central et une langue, puis
							laissez Framly produire les scenes, l'audio, les images, les clips
							et l'assemblage.
						</Typography>
					</div>

					<div className="mt-8 grid gap-3 sm:grid-cols-3">
						{TEMPLATE_CARDS.map((card) => {
							const Icon = card.icon;

							return (
								<div
									key={card.title}
									className="rounded-[1.5rem] border border-border bg-surface-2/80 p-5"
								>
									<div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
										<Icon className="h-5 w-5" />
									</div>
									<div className="space-y-1.5">
										<Typography variant="p" className="font-semibold">
											{card.title}
										</Typography>
										<Typography variant="sm" color="muted">
											{card.description}
										</Typography>
									</div>
								</div>
							);
						})}
					</div>

					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Link href="/login?mode=signup">
							<Button size="lg" rightIcon={Sparkles}>
								Creer ma premiere video
							</Button>
						</Link>
						<Link href="/pricing">
							<Button size="lg" variant="outline" rightIcon={Wand2}>
								Voir les tarifs
							</Button>
						</Link>
					</div>
				</div>

				<div className="rounded-[2rem] border border-border bg-panel p-6 text-white shadow-[0_28px_80px_-24px_rgba(0,0,0,0.82)] sm:p-8">
					<div className="flex items-center justify-between">
						<Typography variant="p" className="font-semibold text-white">
							Apercu de generation
						</Typography>
						<div className="rounded-full border border-border bg-surface/40 px-3 py-1 text-xs text-foreground/75">
							En quelques etapes
						</div>
					</div>

					<div className="mt-6 space-y-4">
						{WORKFLOW_STEPS.map((step, index) => (
							<div
								key={step}
								className="flex items-start gap-4 rounded-[1.25rem] border border-border bg-surface/30 p-4"
							>
								<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
									{index + 1}
								</div>
								<div className="space-y-1">
									<Typography variant="p" className="font-semibold text-white">
										{step}
									</Typography>
									<Typography variant="sm" className="text-muted-foreground">
										{index === 0 &&
											"Exemple: histoire, science, storytelling, pop culture ou narration dramatique."}
										{index === 1 &&
											"Le studio prepare le script, les durees, les prompts d'image et la structure de chaque scene."}
										{index === 2 &&
											"Vous suivez l'avancement et finalisez l'assemblage dans votre espace de creation."}
									</Typography>
								</div>
							</div>
						))}
					</div>

					<div className="mt-6 rounded-[1.5rem] border border-primary/20 bg-brand-soft p-4 text-sm text-foreground/90">
						3 generations pour tester le studio, puis un plan Pro pour
						continuer a creer sans limite.
					</div>
				</div>
			</div>
		</div>
	);
}
