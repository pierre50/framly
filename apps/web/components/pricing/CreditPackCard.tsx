"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface CreditPackCardProps {
	title: string;
	credits: number;
	price: string;
	description?: string;
	metaLabel?: string;
	highlight?: boolean;
	variant?: "dashboard" | "marketing";
	isLoading?: boolean;
	buttonText?: string;
	disabled?: boolean;
	highlightLabel?: string;
	onAction: () => void;
}

export function CreditPackCard({
	title,
	credits,
	price,
	description,
	metaLabel,
	highlight = false,
	variant = "dashboard",
	isLoading = false,
	buttonText,
	disabled = false,
	highlightLabel,
	onAction,
}: CreditPackCardProps) {
	const isMarketing = variant === "marketing";

	return (
		<div
			className={cn(
				"group flex items-center justify-between gap-4 rounded-(--radius) border p-5 transition-all duration-300",
				isMarketing
					? "border-white/10 bg-white/5 hover:bg-white/10"
					: "border-border bg-surface-2 hover:border-primary/30 hover:bg-surface",
				highlight && "border-primary/40 ring-1 ring-primary/30",
			)}
		>
			<div className="space-y-1">
				<div className="flex items-center gap-2">
					<p
						className={cn(
							"font-bold",
							isMarketing ? "text-white" : "text-foreground",
						)}
					>
						{title}
					</p>
					{highlight && (
						<span className="rounded-full bg-primary px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-primary-foreground">
							{highlightLabel}
						</span>
					)}
				</div>

				<div className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-widest italic">
					{!isMarketing && (
						<Check size={12} className="text-primary" strokeWidth={3} />
					)}
					<p className={isMarketing ? "text-muted-foreground" : "text-primary"}>
						{metaLabel ?? `${credits} credits`}
					</p>
				</div>
				{description && (
					<p className="text-sm text-muted-foreground">{description}</p>
				)}
			</div>

			<Button
				onClick={onAction}
				loading={isLoading}
				disabled={disabled}
				variant={highlight || isMarketing ? "primary" : "outline"}
				className="font-bold min-w-[90px]"
			>
				{buttonText ?? `${price}€`}
			</Button>
		</div>
	);
}
