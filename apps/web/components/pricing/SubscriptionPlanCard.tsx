"use client";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "../ui/Card";
import { List } from "../ui/List";
import { Typography } from "../ui/Typography";

interface SubscriptionPlanCardProps {
	title: string;
	subtitle?: string;
	price: string | number;
	unit: string;
	features: string[];
	highlighted?: boolean;
	buttonText: string;
	buttonVariant?: "primary" | "outline" | "ghost";
	onAction?: () => void;
	isLoading?: boolean;
	disabled?: boolean;
	badge?: string;
	className?: string;
}

export function SubscriptionPlanCard({
	title,
	subtitle,
	price,
	unit,
	features,
	buttonText,
	buttonVariant = "primary",
	isLoading = false,
	onAction,
	badge,
	className,
}: SubscriptionPlanCardProps) {
	return (
		<Card className={cn("flex flex-col", className)}>
			{badge && (
				<div className="absolute top-0 right-0 bg-secondary text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-widest">
					{badge}
				</div>
			)}
			<CardHeader>
				<CardTitle asChild>
					<Typography variant="div" className="text-2xl">
						{title}
					</Typography>
				</CardTitle>
				{subtitle && <CardDescription>{subtitle}</CardDescription>}
			</CardHeader>

			<CardContent className="flex-1">
				<div className="mb-4 flex items-baseline gap-2">
					<Typography variant="h1">{price}€</Typography>
					<Typography variant="sm" color="muted">
						{unit}
					</Typography>
				</div>

				<List variant="check" items={features} />
			</CardContent>

			{onAction && (
				<CardFooter>
					<Button
						variant={buttonVariant}
						loading={isLoading}
						disabled={isLoading}
						fullWidth
						onClick={onAction}
					>
						{buttonText}
					</Button>
				</CardFooter>
			)}
		</Card>
	);
}
