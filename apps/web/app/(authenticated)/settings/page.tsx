"use client";

import { Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { IdentityFields } from "@/components/auth/IdentifyFields";
import { Button } from "@/components/ui/Button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

export default function ProfileSettingsPage() {
	const { profile, setProfile } = useUser();
	const { copy } = useLanguage();
	const [isSaving, setIsSaving] = useState(false);

	const [formData, setFormData] = useState({
		email: "",
		firstName: "",
		lastName: "",
	});

	const isFormValid = useMemo(() => {
		return (
			formData.firstName.trim().length > 0 &&
			formData.lastName.trim().length > 0
		);
	}, [formData]);

	const hasChanged = useMemo(() => {
		if (!profile) return false;
		return (
			formData.firstName !== (profile.firstName || "") ||
			formData.lastName !== (profile.lastName || "")
		);
	}, [formData, profile]);

	useEffect(() => {
		if (profile) {
			setFormData({
				email: profile.email || "",
				firstName: profile.firstName || "",
				lastName: profile.lastName || "",
			});
		}
	}, [profile]);

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!isFormValid) return;

		setIsSaving(true);
		try {
			const res = await apiClient.patch("/profiles/me", formData);
			setProfile(res.data);
			toast.success(copy.settings.profile.saveSuccess);
		} catch (_error) {
			toast.error(copy.settings.profile.saveError);
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Card className="scroll-mt-40">
			<form onSubmit={handleSave}>
				<CardHeader>
					<CardTitle>{copy.settings.profile.title}</CardTitle>
					<CardDescription>
						{copy.settings.profile.description}
					</CardDescription>
				</CardHeader>

				<CardContent className="flex flex-col gap-4">
					<IdentityFields formData={formData} setFormData={setFormData} />

					<FormField
						id="email"
						label={copy.settings.profile.emailLabel}
					>
						<Input id="email" value={formData.email} readOnly />
						<Typography variant="sm" color="muted" italic>
							{copy.settings.profile.emailReadonly}
						</Typography>
					</FormField>
				</CardContent>

				<CardFooter>
					<div className="ml-auto">
						<Button
							type="submit"
							loading={isSaving}
							disabled={!isFormValid || !hasChanged}
							leftIcon={Save}
						>
							{copy.settings.profile.save}
						</Button>
					</div>
				</CardFooter>
			</form>
		</Card>
	);
}
