import { APP_CONFIG, webCopy } from "@framly/shared";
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
						{webCopy.app.betaBanner.message}{" "}
						<a href="/faq#is-beta" className="underline font-medium">
							{webCopy.app.betaBanner.learnMore}
						</a>
					</Alert>
				)}

				{children}
			</main>

			<Footer variant="marketing" />
		</div>
	);
}
