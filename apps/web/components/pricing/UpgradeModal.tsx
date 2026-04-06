"use client";

import { getSubscriptionPlans } from "@framly/shared";
import { Rocket, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/Dialog";
import { apiClient } from "@/lib/api-client";
import { useLanguage } from "@/context/LanguageContext";
import { Callout } from "../ui/Callout";
import { IconBox } from "../ui/IconBox";
import { List } from "../ui/List";
import { Typography } from "../ui/Typography";

interface UpgradeModalProps {
	isOpen: boolean;
	onClose: () => void;
	reason?: "limit_reached" | "feature_locked";
	limitType?: "projects" | "analyses" | "files";
}

export function UpgradeModal({ isOpen, onClose }: UpgradeModalProps) {
	const [isLoading, setIsLoading] = useState(false);
	const { language } = useLanguage();
	const proPlan = getSubscriptionPlans(language).find((p) => p.id === "pro")!;

	const handleUpgrade = async () => {
		setIsLoading(true);
		try {
			const { data } = await apiClient.post("/billing/create-checkout", {
				priceId: proPlan.stripePriceId,
				isSubscription: true,
			});
			if (data.url) window.location.href = data.url;
		} catch {
			toast.error("Erreur lors du lancement du paiement");
			setIsLoading(false);
		}
	};

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="max-w-3xl p-0 overflow-hidden border-none">
				<div className="sr-only">
					<DialogTitle>Passer au plan Pro Framly</DialogTitle>
					<DialogDescription>
						Debloquez l&apos;acces a une offre accompagnee pour votre studio.
					</DialogDescription>
				</div>
				<div className="grid grid-cols-1 md:grid-cols-5 h-full">
					<div className="bg-secondary p-8 md:col-span-2 flex flex-col justify-between">
						<div>
							<IconBox
								icon={Rocket}
								variant="primary"
								size="xl"
								className="mb-6"
							/>
							<div className="mb-6">
								<Typography variant="h1" color="white">
									Rechargez en credits.
								</Typography>
							</div>
							<List
								items={[
									"Packs de credits pour continuer a produire",
									"Support prioritaire si vous passez sur Pro",
									"Paiement Stripe securise",
									"Sans engagement sur les packs",
								]}
								variant="check"
								color="primary"
								textColor="mutedDark"
							/>
						</div>
					</div>

					<div className="md:col-span-3 bg-white p-8 flex flex-col justify-center">
						<div className="mb-6">
							<Typography variant="h2">Passez au Pro</Typography>
							<Typography variant="p">
								Activez l&apos;accompagnement studio si vous produisez en volume.
							</Typography>
						</div>

						<Callout variant="muted" className="mb-8">
							<div className="flex justify-between items-center">
								<Typography bold>{proPlan.title}</Typography>
								<div className="text-right flex items-end">
									<Typography variant="h1" color="primary">
										{proPlan.price}€
									</Typography>
									<Typography>{proPlan.unit}</Typography>
								</div>
							</div>
							<Typography variant="sm">{proPlan.subtitle}</Typography>
						</Callout>

						<div className="space-y-3">
							<Button
								variant="primary"
								loading={isLoading}
								fullWidth
								rightIcon={Sparkles}
								onClick={handleUpgrade}
							>
								Devenir Pro maintenant
							</Button>

							<Button variant="ghost" onClick={onClose} fullWidth>
								Continuer en gratuit
							</Button>
						</div>

						<Typography variant="sm" color="muted" className="text-center mt-6">
							Paiement sécurisé via Stripe. <br />
							Annulez sans frais supplémentaires en un clic.
						</Typography>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
