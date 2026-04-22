export function normalizeNarrativeRole(value?: string | null): string {
	const cleaned = value?.trim();
	if (!cleaned) return "";
	return cleaned
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "");
}
