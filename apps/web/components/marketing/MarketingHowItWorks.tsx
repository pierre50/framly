import { MarketingSection } from "@/components/marketing/MarketingSection";
import { MarketingTypography } from "@/components/marketing/MarketingTypography";
import { Badge } from "@/components/ui/Badge";
import { Typography } from "@/components/ui/Typography";

export function MarketingHowItWorks() {
	return (
		<MarketingSection variant="gradient" id="how-it-works" className="py-32">
			<div className="max-w-7xl mx-auto space-y-32">
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
					<div className="space-y-8 animate-in fade-in slide-in-from-left-8 duration-700">
						<div className="space-y-6">
							<div className="relative z-10 space-y-4">
								<Badge
									size="lg"
									variant="primaryGlass"
									className="rounded-full"
								>
									Etape 1
								</Badge>
								<MarketingTypography variant="sectionTitle">
									Decrivez la video <br /> que vous voulez publier.
								</MarketingTypography>
							</div>
						</div>
						<MarketingTypography variant="body">
							Un prompt suffit pour lancer le projet. Choisissez ensuite un
							template, un nombre de scenes et un personnage si vous voulez une
							coherence visuelle plus marquee.
						</MarketingTypography>

						<div className="flex items-start gap-4 rounded-2xl border border-border bg-surface/70 p-5">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary font-bold shadow-sm">
								1
							</div>
							<Typography color="muted" variant="sm" italic>
								"Une seule entree, puis le studio prend le relais sur toute la
								structure du projet."
							</Typography>
						</div>
					</div>

					<div className="relative group">
						<div className="rounded-[2rem] border border-border bg-surface/80 p-8 shadow-[0_20px_48px_-28px_rgba(0,0,0,0.7)]">
							<div className="space-y-3">
								<Typography variant="p" bold>
									Prompt de depart
								</Typography>
								<div className="rounded-2xl border border-border bg-panel/70 p-5 text-sm leading-relaxed text-muted-foreground">
									"Explique pourquoi la chute de Rome a change l'Europe en 60
									secondes, avec un ton clair et memorable."
								</div>
							</div>
						</div>
					</div>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
					<div className="lg:order-2 space-y-8">
						<div className="relative z-10 space-y-4">
							<Badge variant="successGlass" size="lg" className="rounded-full">
								Etape 2
							</Badge>
							<MarketingTypography variant="sectionTitle">
								Revoyez les scenes <br /> avant production.
							</MarketingTypography>
						</div>
						<MarketingTypography variant="body">
							Framly prepare la narration, les prompts d'image et la duree de
							chaque scene. Vous pouvez ajuster avant de lancer la generation
							des medias.
						</MarketingTypography>
					</div>

					<div className="lg:order-1 relative group">
						<div className="rounded-[2rem] border border-border bg-panel p-8 text-white shadow-[0_24px_52px_-24px_rgba(0,0,0,0.8)]">
							<div className="space-y-4">
								<Typography variant="p" bold className="text-white">
									Scenes generees
								</Typography>
								<div className="space-y-3">
									{["Hook d'ouverture", "Explication principale", "Conclusion memorable"].map((item, index) => (
										<div
											key={item}
											className="flex items-center gap-3 rounded-2xl border border-border bg-surface/30 p-4"
										>
											<div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
												{index + 1}
											</div>
											<Typography variant="sm" className="text-foreground/90">
												{item}
											</Typography>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
					<div className="space-y-8">
						<div className="relative z-10 space-y-4">
							<Badge size="lg" variant="primaryGlass" className="rounded-full">
								Etape 3
							</Badge>
							<MarketingTypography variant="sectionTitle">
								Generez, suivez <br /> et assemblez.
							</MarketingTypography>
						</div>
						<MarketingTypography variant="body">
							Le studio enchaine audio, images puis clips video. Vous suivez
							l'avancement scene par scene avant de lancer l'assemblage final.
						</MarketingTypography>
					</div>

					<div className="relative group">
						<div className="rounded-[2rem] border border-border bg-surface/80 p-8 shadow-[0_20px_48px_-28px_rgba(0,0,0,0.7)]">
							<div className="space-y-3">
								<Typography variant="p" bold>
									Phases visibles
								</Typography>
								<div className="grid grid-cols-2 gap-3">
									{["Prompt", "Scenes", "Voix", "Images", "Videos", "Assemblage"].map((item) => (
										<div
											key={item}
											className="rounded-xl border border-border bg-panel/55 px-4 py-3 text-sm font-medium text-foreground/85"
										>
											{item}
										</div>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</MarketingSection>
	);
}
