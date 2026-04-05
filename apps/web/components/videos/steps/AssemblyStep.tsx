"use client";

import { Loader2 } from "lucide-react";
import { Typography } from "@/components/ui/Typography";
import { VideoStepFooter } from "./VideoStepFooter";

interface AssemblyStepProps {
	isBusy: boolean;
	hasFinalVideo: boolean;
	onBack: () => void;
	onOpenFinalVideo: () => void;
}

export function AssemblyStep({
	isBusy,
	hasFinalVideo,
	onBack,
	onOpenFinalVideo,
}: AssemblyStepProps) {
	return (
		<>
			<div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
				{isBusy ? (
					<>
						<Loader2 className="h-12 w-12 animate-spin text-primary" />
						<Typography color="muted">
							L'assemblage est en cours. Le polling reste actif uniquement
							pendant cette phase.
						</Typography>
					</>
				) : (
					<>
						<Typography variant="h3">Assemblage termine</Typography>
						<Typography color="muted">
							La video finale est prete, tu peux revenir dessus quand tu veux.
						</Typography>
					</>
				)}
			</div>

			<VideoStepFooter
				isFirstStep={false}
				onBack={onBack}
				continueLabel="Voir la video"
				continueDisabled={!hasFinalVideo || isBusy}
				onContinue={onOpenFinalVideo}
			/>
		</>
	);
}
