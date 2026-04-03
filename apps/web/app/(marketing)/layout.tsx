import { APP_CONFIG } from "@framly/shared";
import { Navbar } from "@/components/marketing/NavBar";
import { Footer } from "@/components/public/Footer";
import { Alert } from "@/components/ui/Alert";

export default function MarketingLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-col min-h-screen">
			<Navbar />

			<main className="flex-1">
				{APP_CONFIG.IS_BETA && (
					<Alert
						variant="default"
						className="absolute rounded-none text-center"
					>
						{APP_CONFIG.BETA_MESSAGE}{" "}
						<a href="/faq#is-beta" className="underline font-medium">
							En savoir plus
						</a>
					</Alert>
				)}

				{children}
			</main>

			<Footer variant="marketing" />
		</div>
	);
}
