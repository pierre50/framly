import { Skeleton } from "@/components/ui/Skeleton";

export function ScenePlaceholder() {
	return (
		<div className="flex gap-4 p-4 rounded-xl border border-border bg-muted/20 opacity-50 animate-pulse">
			<div className="shrink-0 w-18 h-32 rounded-lg bg-muted" />
			<div className="flex flex-col justify-between flex-1 py-1 gap-3">
				<Skeleton className="h-4 w-16 rounded" />
				<div className="flex flex-col gap-1.5">
					<Skeleton className="h-3 w-full rounded" />
					<Skeleton className="h-3 w-3/4 rounded" />
				</div>
			</div>
		</div>
	);
}
