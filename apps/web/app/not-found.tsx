import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";

export default function NotFound() {
	return (
		<div className="min-h-screen flex flex-col items-center justify-center bg-background px-6">
			<div className="text-center max-w-md flex-col flex gap-3">
				<Typography variant="h1">404</Typography>
				<Typography variant="h2">Page non trouvée</Typography>
				<Typography variant="p">
					La page que vous recherchez n'existe pas ou a été déplacée.
				</Typography>
				<Link href="/">
					<Button>Retour à l'accueil</Button>
				</Link>
			</div>
		</div>
	);
}
