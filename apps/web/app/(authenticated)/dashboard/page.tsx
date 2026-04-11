"use client";

import {
	AlertCircle,
	CheckCircle2,
	Clock3,
	Coins,
	Sparkles,
	Video,
} from "lucide-react";
import Link from "next/link";
import { ProjectItem } from "@/components/dashboard/ProjectItem";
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
import { useLanguage } from "@/context/LanguageContext";
import { useProjects } from "@/context/ProjectsContext";
import { useUser } from "@/context/UserContext";

/* ---------- Main ---------- */
export default function DashboardHub() {
	const { copy, language } = useLanguage();
	const { credits } = useUser();
	const { projects, activeProjects, loading } = useProjects();

	const visibleProjects = projects.filter((project) => !project.isArchived);
	const recentProjects = visibleProjects.slice(0, 4);
	const completedProjects = visibleProjects.filter(
		(project) => project.status === "done",
	);
	const erroredProjects = visibleProjects.filter(
		(project) => project.status === "error",
	);
	const latestActiveProject = activeProjects[0];
	const processingDescription =
		activeProjects.length > 0
			? language === "en"
				? `${activeProjects.length} video${activeProjects.length > 1 ? "s are" : " is"} still processing.`
				: `${activeProjects.length} video${activeProjects.length > 1 ? "s sont" : " est"} encore en cours de generation.`
			: copy.dashboard.hub.overview.nextActions.noGenerationInProgress;
	const errorsDescription =
		erroredProjects.length > 0
			? language === "en"
				? `${erroredProjects.length} project${erroredProjects.length > 1 ? "s need" : " needs"} review.`
				: `${erroredProjects.length} projet${erroredProjects.length > 1 ? "s demandent" : " demande"} une verification.`
			: copy.dashboard.hub.overview.nextActions.noErrors;

	if (!loading && visibleProjects.length === 0) {
		const emptyCopy = copy.dashboard.hub.empty;
		return (
			<div className="space-y-6">
				<Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-brand-soft via-surface to-surface-2">
					<CardContent className="flex flex-col gap-6 p-6 sm:p-8">
						<div className="space-y-3">
							<div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-surface/90 px-3 py-1 text-sm text-primary shadow-sm">
								<Sparkles className="h-4 w-4" />
								<span>{emptyCopy.badge}</span>
							</div>
							<div className="space-y-2">
								<Typography variant="h2">{emptyCopy.title}</Typography>
								<Typography color="muted" className="max-w-2xl">
									{emptyCopy.description}
								</Typography>
							</div>
						</div>

						<MetricCard
							label={copy.dashboard.hub.overview.metrics.credits}
							value={credits}
							icon={Coins}
							tone="default"
							className="max-w-sm"
						/>

						<EmptyState
							title={emptyCopy.stateTitle}
							description={emptyCopy.stateDescription}
							icon={Video}
							action={
								<Link
									href="/projects/new"
									className={buttonVariants({ variant: "primary" })}
								>
									{emptyCopy.action}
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
			{(() => {
				const overviewCopy = copy.dashboard.hub.overview;
				return (
					<Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-brand-soft via-surface to-surface-2">
						<CardContent className="flex flex-col gap-6 p-6 sm:p-8">
							<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
								<div className="space-y-3">
									<div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-surface/90 px-3 py-1 text-sm text-primary shadow-sm">
										<Sparkles className="h-4 w-4" />
										<span>{overviewCopy.badge}</span>
									</div>
									<div className="space-y-2">
										<Typography variant="h2">{overviewCopy.title}</Typography>
										<Typography color="muted" className="max-w-2xl">
											{overviewCopy.description}
										</Typography>
									</div>
								</div>

								<Link
									href={latestActiveProject ? `/projects/${latestActiveProject.id}` : "/projects"}
									className={buttonVariants({ variant: "outline" })}
								>
									{latestActiveProject
										? overviewCopy.resumeGeneration
										: overviewCopy.viewAllVideos}
								</Link>
							</div>

							<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
								<MetricCard
									label={overviewCopy.metrics.credits}
									value={credits}
									icon={Coins}
									tone="default"
								/>
								<MetricCard
									label={overviewCopy.metrics.totalVideos}
									value={visibleProjects.length}
									icon={Video}
									tone="default"
								/>
								<MetricCard
									label={overviewCopy.metrics.inProgress}
									value={activeProjects.length}
									icon={Clock3}
									tone="warning"
								/>
								<MetricCard
									label={overviewCopy.metrics.completed}
									value={completedProjects.length}
									icon={CheckCircle2}
									tone="success"
								/>
								<MetricCard
									label={overviewCopy.metrics.errors}
									value={erroredProjects.length}
									icon={AlertCircle}
									tone="error"
								/>
							</div>
						</CardContent>
					</Card>
				);
			})()}

			<div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
				<Card>
					<CardHeader>
						<SectionHeader
							title={copy.dashboard.hub.overview.recentVideos.title}
							description={copy.dashboard.hub.overview.recentVideos.description}
							action={
								<Link
									href="/projects"
									className={buttonVariants({ variant: "ghost", size: "sm" })}
								>
									{copy.dashboard.hub.overview.recentVideos.viewAll}
								</Link>
							}
						/>
					</CardHeader>
					<CardContent className="space-y-4">
						{loading ? (
							<Typography color="muted" className="py-8 text-center">
								{copy.dashboard.hub.overview.recentVideos.loading}
							</Typography>
						) : (
							recentProjects.map((project) => (
								<ProjectItem key={project.id} project={project} showActions />
							))
						)}
					</CardContent>
				</Card>

				<div className="space-y-6">
					<Card variant="muted">
						<CardHeader>
							<CardTitle>{copy.dashboard.hub.overview.nextActions.title}</CardTitle>
							<CardDescription className="text-muted-foreground">
								{copy.dashboard.hub.overview.nextActions.description}
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<ActionCard
								title={copy.dashboard.hub.overview.nextActions.newVideoTitle}
								description={
									copy.dashboard.hub.overview.nextActions.newVideoDescription
								}
								action={
									<Link
										href="/projects/new"
										className={buttonVariants({
											variant: "primary",
											size: "sm",
										})}
									>
										{copy.dashboard.hub.overview.nextActions.newVideoAction}
									</Link>
								}
							/>

							<ActionCard
								title={copy.dashboard.hub.overview.nextActions.watchProcessingTitle}
								description={processingDescription}
							/>

							<ActionCard
								title={copy.dashboard.hub.overview.nextActions.handleErrorsTitle}
								description={errorsDescription}
							/>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
