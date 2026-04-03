"use client";

import {
	AlertCircle,
	ArrowRight,
	Calculator,
	FileText,
	TrendingUp,
	Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { VideoItem } from "@/components/dashboard/VideoItem";
import { Button } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { Card, CardContent } from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { List } from "@/components/ui/List";
import { Typography } from "@/components/ui/Typography";
import { useVideos } from "@/context/VideosContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

interface UserStats {
	totalAnalysesDone: number;
	totalSimulations: number;
	totalQuoteAnalyses: number;
	totalProjects: number;
	lastActivityAt: string | null;
}

const StatValue = ({
	value,
	isLoading,
	color = "default",
}: {
	value: React.ReactNode;
	isLoading: boolean;
	color?: React.ComponentProps<typeof Typography>["color"];
}) => {
	if (isLoading) {
		return (
			<div className="h-7 w-16 bg-slate-200 animate-pulse rounded-md mt-1" />
		);
	}

	return (
		<Typography variant="h2" color={color}>
			{value}
		</Typography>
	);
};

/* ---------- Onboarding CTA quand pas de projet ---------- */
const OnboardingCTA = () => {
	const { createVideo } = useCreateVideo();

	return (
		<div className="space-y-8">
			<Card variant="dashed">
				<CardContent className="flex flex-col items-center gap-4 justify-center text-center">
					<IconBox icon={Zap} variant="primary" size="xl" />
					<div className="space-y-2">
						<Typography variant="h2">
							Lancez votre première expertise
						</Typography>
						<Typography color="muted" className="max-w-md mx-auto">
							Choisissez comment débuter. Notre IA s'occupe de la technique pour
							sécuriser vos travaux.
						</Typography>
					</div>
				</CardContent>
			</Card>
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<Callout
					icon={Calculator}
					isClickable
					size="lg"
					onClick={() => createVideo()}
				>
					<div className="space-y-4">
						<Typography variant="h3" bold>
							Faire une estimation
						</Typography>
						<List
							variant="checkCircle"
							size="sm"
							color="success"
							items={[
								"Moteur de calcul hybride (Code + IA)",
								"Taux horaires ajustés par région",
								"Analyse visuelle via vos photos",
							]}
						/>
					</div>
				</Callout>
				<Callout
					icon={FileText}
					isClickable
					size="lg"
					onClick={() => createVideo(undefined, { redirectSuffix: "/devis" })}
				>
					<div className="space-y-4">
						<Typography variant="h3" bold>
							Analyser des devis
						</Typography>
						<List
							variant="checkCircle"
							size="sm"
							color="primary"
							items={[
								"Vérification SIRET, décennale, RGE",
								"Détection des prix anormaux",
								"Comparaison automatique",
							]}
						/>
					</div>
				</Callout>
			</div>
		</div>
	);
};

/* ---------- Bandeau quota ---------- */
const QuotaBanner = ({ remaining }: { remaining: number }) => {
	const router = useRouter();
	if (remaining > 1) return null;

	return (
		<Callout variant="error" icon={AlertCircle} iconVariant="error">
			<div className="flex items-center justify-between w-full">
				<div>
					<Typography bold>
						{remaining === 0
							? "Vous avez épuisé vos analyses gratuites"
							: "Il vous reste 1 analyse gratuite"}
					</Typography>
					<Typography variant="sm" color="muted">
						Passez Pro pour des analyses illimitées.
					</Typography>
				</div>
				<Button
					size="sm"
					variant="destructive"
					rightIcon={ArrowRight}
					onClick={() => router.push("/settings/pricing")}
				>
					Passer Pro
				</Button>
			</div>
		</Callout>
	);
};

/* ---------- Main ---------- */
export default function DashboardHub() {
	const { activeVideos, loading } = useVideos();
	const { profile } = useUser();
	const [loadingStats, setLoadingStats] = useState(false);

	const [stats, setStats] = useState<UserStats | null>(null);

	const retrieveStats = useCallback(async () => {
		setLoadingStats(true);
		try {
			const res = await apiClient.get("/profiles/me/stats");
			setStats(res.data?.stats ?? null);
		} catch (err) {
			console.error("Erreur lors du stats du profile", err);
		} finally {
			setLoadingStats(false);
		}
	}, []);

	const isPro = profile?.planType === "pro";
	const analysesRemaining = profile?.analysesRemaining ?? 3;

	const recentVideos = activeVideos.slice(0, 5);

	useEffect(() => {
		retrieveStats();
	}, [retrieveStats]);

	return (
		<div className="space-y-6">
			{/* Quota warning */}
			{!isPro && <QuotaBanner remaining={analysesRemaining} />}

			{/* Stats */}
			<div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
				<Callout icon={FileText} iconVariant="primary">
					<Typography variant="sm" color="muted">
						Projets actifs
					</Typography>
					<StatValue
						isLoading={loadingStats}
						value={stats?.totalProjects ?? activeVideos.length}
						color="primary"
					/>
				</Callout>
				<Callout icon={TrendingUp} iconVariant="success">
					<Typography variant="sm" color="muted">
						Analyses réalisées
					</Typography>
					<StatValue
						isLoading={loadingStats}
						value={stats?.totalAnalysesDone ?? "0"}
					/>
				</Callout>
				<Callout
					icon={Zap}
					iconVariant={analysesRemaining <= 1 && !isPro ? "error" : "muted"}
				>
					<Typography variant="sm" color="muted">
						Analyses restantes
					</Typography>
					<StatValue
						isLoading={loadingStats}
						value={isPro ? "∞" : analysesRemaining}
						color={analysesRemaining <= 1 && !isPro ? "error" : "default"}
					/>
				</Callout>
			</div>

			{/* Tabs */}
			<div className="space-y-6">
				{loading ? (
					<Typography color="muted" className="p-8 text-center">
						Chargement...
					</Typography>
				) : activeVideos.length > 0 ? (
					<>
						<div className="px-1">
							<div className="flex items-center justify-between">
								<Typography variant="h3">Projets récents</Typography>
								<Link href="/videos">
									<Button variant="link" size="sm">
										Voir toutes les vidéos
									</Button>
								</Link>
							</div>

							<Typography variant="sm" color="muted">
								Gérez et suivez vos expertises en temps réel.
							</Typography>
						</div>
						<div className="space-y-4">
							{recentVideos.map((project) => (
								<VideoItem key={project.id} project={project} />
							))}
						</div>
					</>
				) : (
					<OnboardingCTA />
				)}
			</div>
		</div>
	);
}
