import { XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Typography } from "@/components/ui/Typography";

interface StepErrorBoxProps {
	title: string;
	description: string;
	errorMessage?: string | null;
	children?: ReactNode;
}

export function StepErrorBox({
	title,
	description,
	errorMessage,
	children,
}: StepErrorBoxProps) {
	return (
		<div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
			<XCircle className="h-8 w-8 text-destructive" />
			<Typography variant="h3">{title}</Typography>
			<Typography color="muted">{description}</Typography>
			{errorMessage ? (
				<div className="w-full rounded-xl border border-destructive/20 bg-background/70 p-3 text-left">
					<Typography variant="sm" className="break-words font-mono text-destructive">
						{errorMessage}
					</Typography>
				</div>
			) : null}
			{children}
		</div>
	);
}
