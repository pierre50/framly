"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface CreditPackCardProps {
	title: string;
	credits: number;
	price: string;
	highlight?: boolean;
	variant?: "dashboard" | "marketing";
	isLoading?: boolean;
	onAction: () => void;
}

export function CreditPackCard({
	title,
	credits,
	price,
	highlight = false,
	variant = "dashboard",
	isLoading = false,
	onAction,
}: CreditPackCardProps) {
	const isMarketing = variant === "marketing";

	return (
		<div
			className={cn(
				"group flex items-center justify-between p-5 rounded-(--radius) border transition-all duration-300",
				isMarketing
					? "bg-white/5 border-white/10 hover:bg-white/10"
					: "bg-slate-50 border-slate-100 hover:border-primary/20",
				highlight && "ring-1 ring-primary/30 border-primary/40",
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
						<span className="text-[9px] bg-primary text-white px-2 py-0.5 rounded-full font-extrabold uppercase tracking-widest">
							Populaire
						</span>
					)}
				</div>

				<div className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-widest italic">
					{!isMarketing && (
						<Check size={12} className="text-primary" strokeWidth={3} />
					)}
					<p className={isMarketing ? "text-muted-foreground" : "text-primary"}>
						{credits} crédits • À vie
					</p>
				</div>
			</div>

			<Button
				onClick={onAction}
				loading={isLoading}
				variant={highlight || isMarketing ? "primary" : "outline"}
				className="font-bold min-w-[90px]"
			>
				{price}€
			</Button>
		</div>
	);
}
