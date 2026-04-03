import { AlertCircle, Check, CheckCircle2, XCircle } from "lucide-react";
import type React from "react";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

const icons = {
	check: Check,
	checkCircle: CheckCircle2,
	warning: AlertCircle,
	error: XCircle,
};

type Size = "default" | "sm" | "xs";
type Color =
	| "primary"
	| "success"
	| "error"
	| "warning"
	| "mutedDark"
	| "muted";

const sizeToVariant: Record<Size, "div" | "p" | "xs"> = {
	default: "div",
	sm: "div",
	xs: "xs",
};

// Map des couleurs Tailwind pour les icônes
const colorMap: Record<Color, string> = {
	primary: "text-primary",
	success: "text-success",
	error: "text-destructive",
	warning: "text-warning",
	muted: "text-muted-foreground",
	mutedDark: "text-muted-dark",
};

interface ListProps
	extends Omit<React.HTMLAttributes<HTMLUListElement>, "color"> {
	items: React.ReactNode[];
	variant?: "dot" | "check" | "checkCircle" | "warning" | "error" | "number";
	color?: Color;
	textColor?: Color;
	size?: Size;
	italic?: boolean;
	bold?: boolean;
	iconClassName?: string;
}

const bgColorMap: Record<Color, string> = {
	primary: "bg-primary",
	success: "bg-success",
	error: "bg-destructive",
	warning: "bg-warning",
	muted: "bg-slate-300",
	mutedDark: "bg-slate-300",
};

const sizeToSpaceY: Record<Size, string> = {
	default: "space-y-4",
	sm: "space-y-2",
	xs: "space-y-1",
};

export const List = ({
	items,
	variant = "dot",
	color = "muted",
	textColor,
	italic = false,
	bold = false,
	size = "default",
	iconClassName,
	className,
	...props
}: ListProps) => {
	const isIconVariant = ["check", "checkCircle", "warning", "error"].includes(
		variant,
	);
	const Icon = isIconVariant ? icons[variant as keyof typeof icons] : null;
	const typoVariant = sizeToVariant[size];
	const spaceYClass = sizeToSpaceY[size];

	return (
		<ul className={cn(spaceYClass, className)} {...props}>
			{items.map((item, index: number) => (
				<li key={index} className="flex items-start gap-3">
					<div
						className={cn(
							"shrink-0 flex items-center justify-center",
							variant === "number" ? "h-8 w-8" : "h-5 pt-2",
						)}
					>
						{variant === "number" ? (
							<div
								className={cn(
									"w-8 h-8 rounded-(--radius) border flex items-center justify-center transition-colors",
									color === "primary" && "bg-primary/10 border-primary",
									color === "success" && "bg-success/10 border-success",
									color === "error" && "bg-destructive/10 border-destructive",
									color === "warning" && "bg-warning/10 border-warning",
									color === "muted" && "bg-muted/50 border-slate-200",
									`border-${color === "primary" ? "primary" : colorMap[color].split("-")[1]}-200`, // Dynamique
									iconClassName,
								)}
							>
								<span
									className={cn("text-[10px] font-extrabold", colorMap[color])}
								>
									{(index + 1).toString().padStart(2, "0")}
								</span>
							</div>
						) : variant === "dot" ? (
							<div
								className={cn(
									"rounded-full bg-slate-300",
									bgColorMap[color],
									size === "xs" ? "h-1 w-1" : "h-1.5 w-1.5",
									iconClassName,
								)}
							/>
						) : Icon ? (
							<Icon
								className={cn(
									size === "xs" ? "h-3 w-3" : "h-4 w-4",
									colorMap[color],
									iconClassName,
								)}
							/>
						) : null}
					</div>

					<Typography
						variant={typoVariant}
						italic={italic}
						bold={bold}
						color={textColor}
						className={cn("flex-1")}
					>
						{item}
					</Typography>
				</li>
			))}
		</ul>
	);
};
