import type { SceneStatus } from "@framly/shared";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<SceneStatus, string> = {
	pending: "En attente",
	generating_audio: "Voix en cours…",
	generating_image: "Image en cours…",
	generating_video: "Vidéo en cours…",
	done: "Prête",
	error: "Erreur",
};

const STATUS_VARIANTS: Record<SceneStatus, string> = {
	pending: "bg-muted text-muted-foreground",
	generating_audio: "bg-amber-500/10 text-amber-600",
	generating_image: "bg-blue-500/10 text-blue-600",
	generating_video: "bg-violet-500/10 text-violet-600",
	done: "bg-emerald-500/10 text-emerald-600",
	error: "bg-destructive/10 text-destructive",
};

function StatusIcon({ status }: { status: SceneStatus }) {
	if (
		status === "generating_audio" ||
		status === "generating_image" ||
		status === "generating_video"
	)
		return <Loader2 className="h-3 w-3 animate-spin" />;
	if (status === "done") return <CheckCircle2 className="h-3 w-3" />;
	if (status === "error") return <XCircle className="h-3 w-3" />;
	return null;
}

export function SceneStatusBadge({ status }: { status: SceneStatus }) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full",
				STATUS_VARIANTS[status],
			)}
		>
			<StatusIcon status={status} />
			{STATUS_LABEL[status]}
		</span>
	);
}
