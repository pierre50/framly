"use client";

import { getVideoUiCopy } from "@framly/shared";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/context/LanguageContext";

interface VideoStepFooterProps {
	onBack?: () => void;
	actions?: ReactNode;
	continueLabel?: string;
	continueDisabled?: boolean;
	onContinue?: () => void | Promise<void>;
}

export function VideoStepFooter({
	onBack,
	actions,
	continueLabel,
	continueDisabled,
	onContinue,
}: VideoStepFooterProps) {
	const { language } = useLanguage();
	const copy = getVideoUiCopy(language);

	function handleContinue() {
		window.scrollTo({ top: 0, behavior: "smooth" });
		void onContinue?.();
	}

	return (
		<div className="sticky bottom-0 mt-2 border-t bg-background/95 px-1 py-4 backdrop-blur">
			<div className="flex items-center gap-3">
				{onBack ? (
					<Button variant="ghost" onClick={onBack} leftIcon={ChevronLeft}>
						{copy.videoStepFooter.back}
					</Button>
				) : null}
				<div className="ml-auto flex items-center gap-2">
					{actions}
					{continueLabel && onContinue ? (
						<Button onClick={handleContinue} disabled={continueDisabled}>
							{continueLabel}
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}
