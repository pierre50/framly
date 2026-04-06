"use client";

import { Download } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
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
	fileName,
	showDownloadButton = true,
	className,
}: PrintLayoutProps) => {
	const { copy, language } = useLanguage();
	const { plan } = useUser();
	const resolvedFileName = fileName ?? copy.app.ui.printLayout.defaultFileName;
	const { printRef, handlePrint, debugHTML } = usePrint(resolvedFileName);

	return (
		<div>
			<div ref={printRef} className="w-full bg-transparent">
				<div className="ds-print-header print-only hidden w-full flex items-center justify-between border-b border-border pb-4">
					<Brand />
					<div className="text-right">
						<Typography color="muted" bold>
							{headerRight || copy.app.ui.printLayout.defaultHeader}
						</Typography>
						<Typography variant="sm" color="muted">
							{copy.app.ui.printLayout.generatedOn}{" "}
							{new Date().toLocaleDateString(
								language === "en" ? "en-US" : "fr-FR",
							)}
						</Typography>
					</div>
				</div>

				<div className={cn("w-full", className)}>{children}</div>

				<div className="ds-print-footer print-only hidden w-full mt-12 border-t border-border pt-4">
					<Typography variant="sm" color="muted" className="text-center block">
						{copy.app.ui.printLayout.footerNotice}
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
						{copy.app.ui.printLayout.downloadPdf}
					</Button>
				</div>
			)}
		</div>
	);
};
