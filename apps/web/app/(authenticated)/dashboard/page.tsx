"use client";

import { AlertCircle, CheckCircle2, Clock3, Sparkles, Video } from "lucide-react";
import Link from "next/link";
import { VideoItem } from "@/components/dashboard/VideoItem";
import { EmptyState } from "@/components/ui/EmptyState";
import { ActionCard } from "@/components/ui/ActionCard";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { MetricCard } from "@/components/ui/MetricCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Typography } from "@/components/ui/Typography";
import { buttonVariants } from "@/components/ui/Button";
import { useVideos } from "@/context/VideosContext";

/* ---------- Main ---------- */
export default function DashboardHub() {
	const { videos, activeVideos, loading } = useVideos();

	const recentVideos = videos.slice(0, 4);
	const completedVideos = videos.filter((video) => video.status === "done");
	const erroredVideos = videos.filter((video) => video.status === "error");
	const latestActiveVideo = activeVideos[0];

	if (!loading && videos.length === 0) {
		return (
			<div className="space-y-6">
				<Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-brand-soft via-surface to-surface-2">
					<CardContent className="flex flex-col gap-6 p-6 sm:p-8">
						<div className="space-y-3">
							<div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-surface/90 px-3 py-1 text-sm text-primary shadow-sm">
								<Sparkles className="h-4 w-4" />
								<span>Studio vidéo IA</span>
							</div>
							<div className="space-y-2">
								<Typography variant="h2">
									Transforme une idée en vidéo prête à partager
								</Typography>
								<Typography color="muted" className="max-w-2xl">
									Rédige un prompt, laisse Framly générer les scènes, la voix
									off et l’assemblage, puis affine le résultat depuis ton espace.
								</Typography>
							</div>
						</div>

						<EmptyState
							title="Aucune vidéo pour le moment"
							description="Commence par un premier sujet. En quelques étapes, tu obtiens un script, des scènes et une vidéo finalisée."
							icon={Video}
							action={
								<Link
									href="/videos/new"
									className={buttonVariants({ variant: "primary" })}
								>
									Créer ma première vidéo
								</Link>
							}
						/>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="space-y-8">
			<Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-brand-soft via-surface to-surface-2">
				<CardContent className="flex flex-col gap-6 p-6 sm:p-8">
					<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
						<div className="space-y-3">
							<div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-surface/90 px-3 py-1 text-sm text-primary shadow-sm">
								<Sparkles className="h-4 w-4" />
								<span>Vue d’ensemble</span>
							</div>
							<div className="space-y-2">
								<Typography variant="h2">
									Ton espace de création vidéo est prêt
								</Typography>
								<Typography color="muted" className="max-w-2xl">
									Retrouve ce qui est en cours, relance rapidement un projet et
									garde un oeil sur tes dernières vidéos.
								</Typography>
							</div>
						</div>

						<Link
							href={latestActiveVideo ? `/videos/${latestActiveVideo.id}` : "/videos"}
							className={buttonVariants({ variant: "outline" })}
						>
							{latestActiveVideo ? "Reprendre la génération" : "Voir toutes les vidéos"}
						</Link>
					</div>

					<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						<MetricCard
							label="Vidéos totales"
							value={videos.length}
							icon={Video}
							tone="default"
						/>
						<MetricCard
							label="En cours"
							value={activeVideos.length}
							icon={Clock3}
							tone="warning"
						/>
						<MetricCard
							label="Terminées"
							value={completedVideos.length}
							icon={CheckCircle2}
							tone="success"
						/>
						<MetricCard
							label="En erreur"
							value={erroredVideos.length}
							icon={AlertCircle}
							tone="error"
						/>
					</div>
				</CardContent>
			</Card>

			<div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
				<Card>
					<CardHeader>
						<SectionHeader
							title="Vidéos récentes"
							description="Les derniers projets créés dans ton espace."
							action={
								<Link
									href="/videos"
									className={buttonVariants({ variant: "ghost", size: "sm" })}
								>
									Tout voir
								</Link>
							}
						/>
					</CardHeader>
					<CardContent className="space-y-4">
						{loading ? (
							<Typography color="muted" className="py-8 text-center">
								Chargement des vidéos...
							</Typography>
						) : (
							recentVideos.map((video) => (
								<VideoItem key={video.id} project={video} showActions />
							))
						)}
					</CardContent>
				</Card>

				<div className="space-y-6">
					<Card variant="muted">
						<CardHeader>
							<CardTitle>À faire maintenant</CardTitle>
							<CardDescription className="text-muted-foreground">
								Les raccourcis les plus utiles pour avancer vite.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<ActionCard
								title="Créer une nouvelle vidéo"
								description="Pars d’un prompt et génère une nouvelle structure de scènes."
								action={
									<Link
										href="/videos/new"
										className={buttonVariants({
											variant: "primary",
											size: "sm",
										})}
									>
										Nouveau projet
									</Link>
								}
							/>

							<ActionCard
								title="Surveiller les traitements"
								description={
									activeVideos.length > 0
										? `${activeVideos.length} vidéo${activeVideos.length > 1 ? "s sont" : " est"} encore en cours de génération.`
										: "Aucune génération en cours pour le moment."
								}
							/>

							<ActionCard
								title="Traiter les erreurs"
								description={
									erroredVideos.length > 0
										? `${erroredVideos.length} projet${erroredVideos.length > 1 ? "s demandent" : " demande"} une vérification.`
										: "Aucune erreur détectée sur tes derniers projets."
								}
							/>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
