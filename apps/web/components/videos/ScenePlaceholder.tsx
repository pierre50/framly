import { Skeleton } from "@/components/ui/Skeleton";
import { SceneCardFrame } from "./SceneCardFrame";
import { SceneThumbnailPanel } from "./SceneThumbnailPanel";

export function ScenePlaceholder() {
	return (
		<SceneCardFrame
			tone="muted"
			thumbnail={<SceneThumbnailPanel className="opacity-70"><div /></SceneThumbnailPanel>}
			header={<Skeleton className="h-4 w-16 rounded" />}
		>
			<div className="flex flex-col gap-1.5">
				<Skeleton className="h-3 w-full rounded" />
				<Skeleton className="h-3 w-3/4 rounded" />
			</div>
		</SceneCardFrame>
	);
}
