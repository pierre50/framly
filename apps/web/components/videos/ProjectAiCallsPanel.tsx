"use client";

import { estimateProjectAiCallCostUsd, type ProjectAiCall } from "@framly/shared";
import {
	AlertTriangle,
	ArrowLeft,
	Coins,
	Hash,
	ReceiptText,
	Timer,
} from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";

function formatJson(value: unknown) {
	return JSON.stringify(value, null, 2);
}

function formatDate(value: string, locale: string) {
	return new Date(value).toLocaleString(locale, {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

function formatTokens(call: ProjectAiCall) {
	if (call.totalTokens != null) return call.totalTokens.toLocaleString();
	if (call.inputTokens == null && call.outputTokens == null) return "—";
	return `${call.inputTokens ?? 0} / ${call.outputTokens ?? 0}`;
}

function formatUsd(value: number, locale: string) {
	return new Intl.NumberFormat(locale, {
		style: "currency",
		currency: "USD",
		minimumFractionDigits: value < 0.01 ? 4 : 2,
		maximumFractionDigits: value < 0.01 ? 4 : 2,
	}).format(value);
}

function formatCostEstimate(
	estimate: ReturnType<typeof estimateProjectAiCallCostUsd>,
	locale: string,
) {
	if (!estimate) return "—";
	return `≈ ${formatUsd(estimate.usd, locale)}`;
}

function formatCompactDuration(milliseconds: number | null, locale: string) {
	if (milliseconds == null) return "—";
	if (milliseconds < 1000) return `${Math.round(milliseconds)} ms`;
	return `${new Intl.NumberFormat(locale, {
		maximumFractionDigits: 1,
	}).format(milliseconds / 1000)} s`;
}

function hasJsonContent(value: Record<string, unknown> | null) {
	return Boolean(value && Object.keys(value).length > 0);
}

function getRequestKindLabel(
	copy: ReturnType<typeof useLanguage>["copy"],
	requestKind: ProjectAiCall["requestKind"],
) {
	if (!requestKind) return null;
	const labels = copy.videos.detail.ai.requestKinds;
	switch (requestKind) {
		case "initial":
			return labels.initial;
		case "json_retry":
			return labels.jsonRetry;
		case "speech_rewrite":
			return labels.speechRewrite;
		case "safety_rewrite":
			return labels.safetyRewrite;
		case "media_prompts":
			return labels.mediaPrompts;
		case "visual_bible":
			return labels.visualBible;
		default:
			return requestKind;
	}
}

export function ProjectAiCallsPanel({
	projectId,
	calls,
}: {
	projectId: string;
	calls: ProjectAiCall[];
}) {
	const { copy, language } = useLanguage();
	const locale = language === "fr" ? "fr-FR" : "en-US";
	const summary = useMemo(() => {
		const costs = calls
			.map((call) => estimateProjectAiCallCostUsd(call))
			.filter((estimate): estimate is NonNullable<typeof estimate> =>
				Boolean(estimate),
			);
		const tokenTotal = calls.reduce((sum, call) => {
			if (call.totalTokens != null) return sum + call.totalTokens;
			return sum + (call.inputTokens ?? 0) + (call.outputTokens ?? 0);
		}, 0);
		const inputTokens = calls.reduce(
			(sum, call) => sum + (call.inputTokens ?? 0),
			0,
		);
		const outputTokens = calls.reduce(
			(sum, call) => sum + (call.outputTokens ?? 0),
			0,
		);
		const latencies = calls
			.map((call) => call.latencyMs)
			.filter((latency): latency is number => latency != null);
		const loggedCostCount = costs.filter((cost) => cost.isLogged).length;
		const estimatedCostCount = costs.length - loggedCostCount;

		return {
			totalCostUsd: costs.reduce((sum, cost) => sum + cost.usd, 0),
			costCount: costs.length,
			loggedCostCount,
			estimatedCostCount,
			tokenTotal,
			inputTokens,
			outputTokens,
			callCount: calls.length,
			errorCount: calls.filter((call) => call.status === "error").length,
			averageLatencyMs:
				latencies.length > 0
					? latencies.reduce((sum, latency) => sum + latency, 0) /
						latencies.length
					: null,
		};
	}, [calls]);

	return (
		<div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-2">
					<Typography variant="h2">{copy.videos.detail.ai.title}</Typography>
					<Typography color="muted">
						{copy.videos.detail.ai.subtitle}
					</Typography>
				</div>
				<Link href={`/projects/${projectId}`}>
					<Button variant="outline" leftIcon={ArrowLeft}>
						{copy.videos.detail.ai.backToCreate}
					</Button>
				</Link>
			</div>

			{calls.length === 0 ? (
				<Card>
					<CardContent>
						<Typography color="muted">{copy.videos.detail.ai.empty}</Typography>
					</CardContent>
				</Card>
			) : (
				<>
					<Card>
						<CardHeader>
							<CardTitle>{copy.videos.detail.ai.summary.title}</CardTitle>
							<CardDescription>
								{copy.videos.detail.ai.summary.description({
									logged: summary.loggedCostCount,
									estimated: summary.estimatedCostCount,
									total: summary.callCount,
								})}
							</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
							<div className="min-w-0">
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-(--radius) bg-reward-soft text-success">
									<Coins className="h-4 w-4" />
								</div>
								<Typography variant="sm" color="muted">
									{copy.videos.detail.ai.summary.totalCost}
								</Typography>
								<Typography variant="h3" className="mt-1">
									{summary.costCount > 0
										? `≈ ${formatUsd(summary.totalCostUsd, locale)}`
									: "—"}
								</Typography>
							</div>
							<div className="min-w-0">
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-(--radius) bg-surface-3 text-ink-soft">
									<Hash className="h-4 w-4" />
								</div>
								<Typography variant="sm" color="muted">
									{copy.videos.detail.ai.summary.totalTokens}
								</Typography>
								<Typography variant="h3" className="mt-1">
									{summary.tokenTotal > 0
										? summary.tokenTotal.toLocaleString(locale)
										: "—"}
								</Typography>
								<Typography variant="xs" color="muted" className="mt-1">
									{copy.videos.detail.ai.summary.tokenBreakdown({
										input: summary.inputTokens,
										output: summary.outputTokens,
									})}
								</Typography>
							</div>
							<div className="min-w-0">
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-(--radius) bg-surface-3 text-ink-soft">
									<ReceiptText className="h-4 w-4" />
								</div>
								<Typography variant="sm" color="muted">
									{copy.videos.detail.ai.summary.callCount}
								</Typography>
								<Typography variant="h3" className="mt-1">
									{summary.callCount.toLocaleString(locale)}
								</Typography>
							</div>
							<div className="min-w-0">
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-(--radius) bg-danger-soft text-destructive">
									<AlertTriangle className="h-4 w-4" />
								</div>
								<Typography variant="sm" color="muted">
									{copy.videos.detail.ai.summary.errorCount}
								</Typography>
								<Typography variant="h3" className="mt-1">
									{summary.errorCount.toLocaleString(locale)}
								</Typography>
							</div>
							<div className="min-w-0">
								<div className="mb-3 flex h-9 w-9 items-center justify-center rounded-(--radius) bg-caution-soft text-warning">
									<Timer className="h-4 w-4" />
								</div>
								<Typography variant="sm" color="muted">
									{copy.videos.detail.ai.summary.averageLatency}
								</Typography>
								<Typography variant="h3" className="mt-1">
									{formatCompactDuration(summary.averageLatencyMs, locale)}
								</Typography>
							</div>
						</CardContent>
					</Card>

					{calls.map((call) => (
						<Card key={call.id}>
							<CardHeader className="gap-4">
								<div className="flex flex-wrap items-center gap-3">
									<CardTitle className="mb-0">
										{call.model ?? copy.videos.detail.ai.cards.response}
									</CardTitle>
									<Badge
										variant={
											call.status === "success"
												? "successGlass"
												: "destructiveGlass"
										}
										className="rounded-full"
									>
										{call.status === "success"
											? copy.videos.detail.ai.status.success
											: copy.videos.detail.ai.status.error}
									</Badge>
									{call.requestKind ? (
										<Badge variant="outline" className="rounded-full">
											{getRequestKindLabel(copy, call.requestKind)}
										</Badge>
									) : null}
								</div>
								<CardDescription className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
									<span>
										{copy.videos.detail.ai.cards.step}: {call.step}
									</span>
									{call.sceneId ? (
										<span>
											{copy.videos.detail.ai.cards.scene}:{" "}
											{call.sceneId.slice(0, 8)}
										</span>
									) : null}
									<span>
										{copy.videos.detail.ai.cards.startedAt}:{" "}
										{formatDate(call.startedAt, locale)}
									</span>
									<span>
										{copy.videos.detail.ai.cards.provider}: {call.provider}
									</span>
									<span>
										{copy.videos.detail.ai.cards.tokens}: {formatTokens(call)}
									</span>
									<span>
										{copy.videos.detail.ai.cards.cost}:{" "}
										{formatCostEstimate(
											estimateProjectAiCallCostUsd(call),
											locale,
										)}
									</span>
									<span>
										{copy.videos.detail.ai.cards.latency}:{" "}
										{formatCompactDuration(call.latencyMs, locale)}
									</span>
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								{call.errorMessage ? (
									<div className="rounded-(--radius) border border-destructive/20 bg-danger-soft p-3">
										<Typography variant="sm" className="font-medium">
											{copy.videos.detail.ai.cards.error}
										</Typography>
										<Typography variant="sm" color="muted">
											{call.errorMessage}
										</Typography>
									</div>
								) : null}

								{(
									[
										{
											key: "system",
											label: copy.videos.detail.ai.cards.systemPrompt,
											value: call.systemPrompt,
										},
										{
											key: "user",
											label: copy.videos.detail.ai.cards.userPrompt,
											value: call.userPrompt,
										},
										{
											key: "final",
											label: copy.videos.detail.ai.cards.finalPrompt,
											value: call.finalPrompt,
										},
										{
											key: "response",
											label: copy.videos.detail.ai.cards.response,
											value: call.responseText,
										},
									] as const
								).map(({ key, label, value }) =>
									typeof value === "string" && value.trim().length > 0 ? (
										<details
											key={key}
											className="rounded-(--radius) border border-border bg-surface-2 p-3"
										>
											<summary className="cursor-pointer text-sm font-medium text-foreground">
												{label}
											</summary>
											<pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
												{value}
											</pre>
										</details>
									) : null,
								)}

								{(
									[
										{
											key: "request-payload",
											label: copy.videos.detail.ai.cards.requestPayload,
											value: call.requestPayload,
										},
										{
											key: "response-payload",
											label: copy.videos.detail.ai.cards.responsePayload,
											value: call.responsePayload,
										},
										{
											key: "metadata",
											label: copy.videos.detail.ai.cards.metadata,
											value: call.metadata,
										},
									] as const
								).map(({ key, label, value }) =>
									hasJsonContent(value) ? (
										<details
											key={key}
											className="rounded-(--radius) border border-border bg-surface-2 p-3"
										>
											<summary className="cursor-pointer text-sm font-medium text-foreground">
												{label}
											</summary>
											<pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
												{formatJson(value)}
											</pre>
										</details>
									) : null,
								)}
							</CardContent>
						</Card>
					))}
				</>
			)}
		</div>
	);
}
