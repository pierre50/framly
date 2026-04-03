import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function MarketingCTAButton() {
	return (
		<Link href="/login?mode=signup">
			<Button
				size="lg"
				className="h-16 px-12 text-xl font-extrabold bg-white text-slate-950 hover:bg-slate-100 shadow-[0_20px_40px_-10px_rgba(255,255,255,0.2)] transition-all hover:scale-105 active:scale-95"
			>
				Démarrer gratuitement
			</Button>
		</Link>
	);
}
