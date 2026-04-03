import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";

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
	return (
		<div className="grid grid-cols-2 gap-4">
			<FormField id="firstName" label="Prénom" error={errors?.firstName}>
				<Input
					id="firstName"
					value={formData.firstName}
					error={!!errors?.firstName}
					onChange={(e) =>
						setFormData({ ...formData, firstName: e.target.value } as T)
					}
				/>
			</FormField>

			<FormField id="lastName" label="Nom" error={errors?.lastName}>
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
