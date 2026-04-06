import { APP_CONFIG, webCopy } from "@framly/shared";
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
					<Typography variant="h1">{webCopy.app.maintenance.title}</Typography>
					<Typography variant="p">
						{webCopy.app.maintenance.description}
					</Typography>
				</div>

				<Separator />

				<div className="space-y-2">
					<Typography variant="sm" color="muted">
						{webCopy.app.maintenance.urgentQuestion}
					</Typography>
					<Link href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`}>
						<Button variant="link" size="sm">
							{APP_CONFIG.SUPPORT_EMAIL}
						</Button>
					</Link>
				</div>
			</div>
		</div>
	);
}
