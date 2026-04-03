"use client";

import { Download } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { usePrint } from "@/hooks/usePrint";
import { cn } from "@/lib/utils";
import { Brand } from "./Brand";
import { Button } from "./Button";
import { Typography } from "./Typography";

interface PrintLayoutProps {
	children: React.ReactNode;
	headerRight?: string;
	fileName?: string;
	showDownloadButton?: boolean;
	className?: string;
}

export const PrintLayout = ({
	children,
	headerRight,
	fileName = "Rapport_Framly",
	showDownloadButton = true,
	className,
}: PrintLayoutProps) => {
	const { plan } = useUser();
	const { printRef, handlePrint, debugHTML } = usePrint(fileName);

	return (
		<div>
			<div ref={printRef} className="w-full bg-transparent">
				<div className="ds-print-header print-only hidden w-full flex items-center justify-between border-b border-slate-200 pb-4">
					<Brand />
					<div className="text-right">
						<Typography color="muted" bold>
							{headerRight || "Rapport d'Expertise"}
						</Typography>
						<Typography variant="sm" color="muted">
							Généré le {new Date().toLocaleDateString("fr-FR")}
						</Typography>
					</div>
				</div>

				<div className={cn("w-full", className)}>{children}</div>

				<div className="ds-print-footer print-only hidden w-full mt-12 pt-4 border-t border-slate-100">
					<Typography variant="sm" color="muted" className="text-center block">
						Framly © 2026 — Analyse de données certifiée. Ce document est une
						estimation basée sur une analyse IA.
					</Typography>
				</div>
			</div>

			{showDownloadButton && plan.limits.canExportPdf && (
				<div className="p-6 pt-0">
					<Button
						className="no-print"
						fullWidth
						leftIcon={Download}
						onClick={() => handlePrint()}
					>
						Télécharger au format PDF
					</Button>
				</div>
			)}
		</div>
	);
};
