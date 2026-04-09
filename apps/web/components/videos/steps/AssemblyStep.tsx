"use client";

import { getVideoUiCopy } from "@framly/shared";
import { Loader2, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { VideoStepFooter } from "./VideoStepFooter";

interface AssemblyStepProps {
	hasError: boolean;
	errorMessage?: string | null;
	isBusy: boolean;
	hasFinalVideo: boolean;
	hasDraftChanges: boolean;
	isRetryingAssembly: boolean;
	isReviewMode: boolean;
	onBack: () => void;
	onStartAssembly: () => void;
	onOpenFinalVideo: () => void;
	onResumeCurrentStep: () => void;
	onRetryAssembly: () => void;
}

export function AssemblyStep({
	hasError,
	errorMessage,
	isBusy,
	hasFinalVideo,
	hasDraftChanges,
	isRetryingAssembly,
	isReviewMode,
	onBack,
	onStartAssembly,
	onOpenFinalVideo,
	onResumeCurrentStep,
	onRetryAssembly,
}: AssemblyStepProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);
	const hasOutdatedFinalVideo = hasFinalVideo && hasDraftChanges;
	const isReadyToStart =
		!isBusy && !hasError && (!hasFinalVideo || hasOutdatedFinalVideo);
	return (
		<>
			<div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
				{isBusy ? (
					<>
						<Loader2 className="h-12 w-12 animate-spin text-primary" />
						<Typography color="muted">
							{copy.assemblyStep.inProgress}
						</Typography>
					</>
				) : isReadyToStart ? (
					<>
						<Typography variant="h3">{copy.assemblyStep.readyTitle}</Typography>
						<Typography color="muted">
							{hasOutdatedFinalVideo
								? copy.assemblyStep.readyWithExistingVideoDescription
								: copy.assemblyStep.readyDescription}
						</Typography>
					</>
				) : hasError ? (
					<div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
						<XCircle className="h-8 w-8 text-destructive" />
						<Typography variant="h3">
							{copy.assemblyStep.failedTitle}
						</Typography>
						<Typography color="muted">
							{copy.assemblyStep.failedDescription}
						</Typography>
						{errorMessage ? (
							<div className="w-full rounded-xl border border-destructive/20 bg-background/70 p-3 text-left">
								<Typography
									variant="sm"
									className="break-words font-mono text-destructive"
								>
									{errorMessage}
								</Typography>
							</div>
						) : null}
						{isReviewMode ? null : (
							<Button
								leftIcon={isRetryingAssembly ? undefined : RefreshCw}
								onClick={onRetryAssembly}
								disabled={isRetryingAssembly}
							>
								{isRetryingAssembly ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										{copy.assemblyStep.retrying}
									</>
								) : (
									copy.assemblyStep.retry
								)}
							</Button>
						)}
					</div>
				) : (
					<>
						<Typography variant="h3">{copy.assemblyStep.doneTitle}</Typography>
						<Typography color="muted">
							{copy.assemblyStep.doneDescription}
						</Typography>
					</>
				)}
			</div>

			<VideoStepFooter
				onBack={onBack}
				actions={
					isReviewMode ? (
						<Button onClick={onResumeCurrentStep}>
							{copy.page.returnToCurrentStep}
						</Button>
					) : undefined
				}
				continueLabel={
					isReviewMode
						? undefined
						: hasFinalVideo && !hasOutdatedFinalVideo
							? copy.assemblyStep.openVideo
							: isReadyToStart
								? copy.assemblyStep.start
								: undefined
				}
				continueDisabled={
					isReviewMode
						? undefined
						: (!hasFinalVideo && !isReadyToStart) || isBusy
				}
				onContinue={
					isReviewMode
						? undefined
						: hasFinalVideo && !hasOutdatedFinalVideo
							? onOpenFinalVideo
							: isReadyToStart
								? onStartAssembly
								: undefined
				}
			/>
		</>
	);
}
