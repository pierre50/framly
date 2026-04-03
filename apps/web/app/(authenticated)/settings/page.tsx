"use client";

import { Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { IdentityFields } from "@/components/auth/IdentifyFields";
import { LocationFields } from "@/components/auth/LocationFields";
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
import { useUser } from "@/context/UserContext";
import { apiClient } from "@/lib/api-client";

export default function ProfileSettingsPage() {
	const { profile, setProfile } = useUser();
	const [isSaving, setIsSaving] = useState(false);

	const [formData, setFormData] = useState({
		email: "",
		firstName: "",
		lastName: "",
		zipCode: "",
		region: "",
	});

	const isFormValid = useMemo(() => {
		return (
			formData.firstName.trim().length > 0 &&
			formData.lastName.trim().length > 0 &&
			formData.zipCode.length === 5 &&
			formData.region.length > 0
		);
	}, [formData]);

	const hasChanged = useMemo(() => {
		if (!profile) return false;
		return (
			formData.firstName !== (profile.firstName || "") ||
			formData.lastName !== (profile.lastName || "") ||
			formData.zipCode !== (profile.zipCode || "") ||
			formData.region !== (profile.region || "")
		);
	}, [formData, profile]);

	useEffect(() => {
		if (profile) {
			setFormData({
				email: profile.email || "",
				firstName: profile.firstName || "",
				lastName: profile.lastName || "",
				zipCode: profile.zipCode || "",
				region: profile.region || "",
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
			toast.success("Profil mis à jour !");
		} catch (_error) {
			toast.error("Erreur lors de la sauvegarde");
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Card className="scroll-mt-40">
			<form onSubmit={handleSave}>
				<CardHeader>
					<CardTitle>Informations personnelles</CardTitle>
					<CardDescription>
						Ces informations seront utilisées pour vos devis.
					</CardDescription>
				</CardHeader>

				<CardContent className="flex flex-col gap-4">
					<IdentityFields formData={formData} setFormData={setFormData} />
					<LocationFields formData={formData} setFormData={setFormData} />

					<FormField id="email" label="Email">
						<Input id="email" value={formData.email} readOnly />
						<Typography variant="sm" color="muted" italic>
							L'email ne peut pas être modifié pour le moment.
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
							Enregistrer les modifications
						</Button>
					</div>
				</CardFooter>
			</form>
		</Card>
	);
}
