import { CheckCircle2, Info, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

export function StatusBadge({
	status,
	label,
}: {
	status?: boolean;
	label: string;
}) {
	if (status === undefined) {
		return (
			<Badge variant="glass" className="h-[20px] gap-1.5">
				<Info className="h-3 w-3" />
				{label}
			</Badge>
		);
	}
	return (
		<Badge
			variant={status ? "successGlass" : "destructiveGlass"}
			className="h-[20px] gap-1.5 px-3 py-1"
		>
			{status ? (
				<CheckCircle2 className="h-3 w-3" />
			) : (
				<XCircle className="h-3 w-3" />
			)}
			{label}
		</Badge>
	);
}
