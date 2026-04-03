import { Construction } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { IconBox } from "@/components/ui/IconBox";
import { Separator } from "@/components/ui/Separator";
import { Typography } from "@/components/ui/Typography";

export default function MaintenancePage() {
	if (process.env.NEXT_PUBLIC_MAINTENANCE_MODE !== "true") {
		redirect("/");
	}
	return (
		<div className="min-h-screen bg-background flex items-center justify-center p-6">
			<div className="max-w-md w-full text-center space-y-8">
				<div className="flex justify-center">
					<IconBox variant="primary" icon={Construction} size="giant" />
				</div>

				<div className="space-y-3">
					<Typography variant="h1">Maintenance en cours</Typography>
					<Typography variant="p">
						Framly est temporairement indisponible pour des opérations de
						maintenance. Nous faisons notre maximum pour rétablir le service
						rapidement.
					</Typography>
				</div>

				<Separator />

				<div className="space-y-2">
					<Typography variant="sm" color="muted">
						Une question urgente ?
					</Typography>
					<Link href="mailto:support@framly.fr">
						<Button variant="link" size="sm">
							support@framly.fr
						</Button>
					</Link>
				</div>
			</div>
		</div>
	);
}
