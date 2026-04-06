"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DangerZoneAction } from "@/components/dashboard/DangerZoneAction";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { Separator } from "@/components/ui/Separator";
import { ChangePasswordDialog } from "@/components/user/ChangePasswordDialog";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

export default function SecuritySettingsPage() {
	const { profile, logout } = useUser();
	const { copy } = useLanguage();
	const router = useRouter();
	const [isDeleting, setIsDeleting] = useState(false);
	const userEmail = profile?.email;

	const handleDeleteAccount = async () => {
		setIsDeleting(true);
		try {
			await apiClient.delete("/auth/me");
			toast.success(copy.settings.security.deleteSuccess);
			logout();
			router.push("/");
		} catch (error) {
			toast.error(copy.settings.security.deleteError);
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-8">
			<Card>
				<CardHeader>
					<CardTitle>{copy.settings.security.passwordTitle}</CardTitle>
					<CardDescription>
						{copy.settings.security.passwordDescription}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ChangePasswordDialog />
				</CardContent>
			</Card>
			<Separator />
			{userEmail && (
				<DangerZoneAction
					title={copy.settings.security.dangerZone.title}
					description={copy.settings.security.dangerZone.description}
					buttonText={copy.settings.security.dangerZone.buttonText}
					dialogTitle={copy.settings.security.dangerZone.dialogTitle}
					dialogDescription={copy.settings.security.dangerZone.dialogDescription}
					confirmationValue={userEmail}
					onConfirm={handleDeleteAccount}
					isLoading={isDeleting}
				/>
			)}
		</div>
	);
}
