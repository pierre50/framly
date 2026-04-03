import camelcaseKeys from "camelcase-keys";

const TECHNICAL_ID_REGEX = /^[A-Z0-9_]+$/;
const UUID_AND_TECH_REGEX =
	/^(?:[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}|[0-9a-fA-F]{32}|[A-Z0-9_]+)$/;

export function mapToCamel<T>(data: unknown): T {
	if (!data) return data as T;
	return camelcaseKeys(data as Record<string, unknown>, {
		deep: true,
		exclude: [TECHNICAL_ID_REGEX, UUID_AND_TECH_REGEX],
	}) as T;
}
