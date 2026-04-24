"use client";

import type { ReactNode } from "react";
import { Loader2, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ProjectSetupFooterProps {
	creditLabel?: string;
	isReadOnly: boolean;
	isLoading: boolean;
	canSubmit: boolean;
	submitLabel: string;
	submitLoadingLabel: string;
	secondaryAction?: ReactNode;
	onSubmit: () => void;
}

export function ProjectSetupFooter({
	creditLabel,
	isReadOnly,
	isLoading,
	canSubmit,
	submitLabel,
	submitLoadingLabel,
	secondaryAction,
	onSubmit,
}: ProjectSetupFooterProps) {
	return (
		<div className="flex items-center justify-between border-t pt-2">
			<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
				{creditLabel ? (
					<>
						<Zap className="h-4 w-4 text-warning" />
						<span>{creditLabel}</span>
					</>
				) : null}
			</div>
			<div className="flex items-center gap-2">
				{secondaryAction}
				{!isReadOnly ? (
					<Button
						onClick={onSubmit}
						disabled={!canSubmit}
						rightIcon={isLoading ? undefined : Sparkles}
					>
						{isLoading ? (
							<>
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								{submitLoadingLabel}
							</>
						) : (
							submitLabel
						)}
					</Button>
				) : null}
			</div>
		</div>
	);
}
