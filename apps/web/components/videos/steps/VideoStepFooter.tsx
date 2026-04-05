"use client";

import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface VideoStepFooterProps {
	isFirstStep: boolean;
	onBack: () => void;
	actions?: ReactNode;
	continueLabel?: string;
	continueDisabled?: boolean;
	onContinue?: () => void;
}

export function VideoStepFooter({
	isFirstStep,
	onBack,
	actions,
	continueLabel,
	continueDisabled,
	onContinue,
}: VideoStepFooterProps) {
	return (
		<div className="sticky bottom-0 mt-2 border-t bg-background/95 px-1 py-4 backdrop-blur">
			<div className="flex items-center justify-between gap-3">
				<Button variant="ghost" onClick={onBack} leftIcon={ChevronLeft}>
					{isFirstStep ? "Modifier le prompt" : "Retour"}
				</Button>
				<div className="flex items-center gap-2">
					{actions}
					{continueLabel && onContinue ? (
						<Button onClick={onContinue} disabled={continueDisabled}>
							{continueLabel}
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}
