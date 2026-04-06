"use client";

import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { useLanguage } from "@/context/LanguageContext";

interface IdentityFormData {
	firstName: string;
	lastName: string;
}

interface IdentityFieldsProps<T extends IdentityFormData> {
	formData: T;
	setFormData: (data: T) => void;
	errors?: { firstName?: string; lastName?: string } | null;
}

export function IdentityFields<T extends IdentityFormData>({
	formData,
	setFormData,
	errors,
}: IdentityFieldsProps<T>) {
	const { copy } = useLanguage();

	return (
		<div className="grid grid-cols-2 gap-4">
			<FormField
				id="firstName"
				label={copy.auth.identityFields.firstName}
				error={errors?.firstName}
			>
				<Input
					id="firstName"
					value={formData.firstName}
					error={!!errors?.firstName}
					onChange={(e) =>
						setFormData({ ...formData, firstName: e.target.value } as T)
					}
				/>
			</FormField>

			<FormField
				id="lastName"
				label={copy.auth.identityFields.lastName}
				error={errors?.lastName}
			>
				<Input
					id="lastName"
					value={formData.lastName}
					error={!!errors?.lastName}
					onChange={(e) =>
						setFormData({ ...formData, lastName: e.target.value } as T)
					}
				/>
			</FormField>
		</div>
	);
}
