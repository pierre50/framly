const SAFE_LOCAL_PROXY_RANGES = "loopback, linklocal, uniquelocal";

function normalizeOrigin(value: string): string | null {
	try {
		return new URL(value).origin;
	} catch {
		return null;
	}
}

export function getTrustedProxyConfig(value?: string): string | boolean {
	if (!value) {
		return SAFE_LOCAL_PROXY_RANGES;
	}

	const normalized = value.trim().toLowerCase();

	if (normalized === "true") {
		return true;
	}

	if (normalized === "false") {
		return false;
	}

	return value;
}

export function getAllowedOrigins(frontendUrl: string): string[] {
	const frontendOrigin = normalizeOrigin(frontendUrl);
	const origins = new Set<string>();

	if (frontendOrigin) {
		origins.add(frontendOrigin);

		const frontend = new URL(frontendOrigin);
		if (frontend.hostname === "framly.fr") {
			origins.add(`https://www.${frontend.hostname}`);
		}
		if (frontend.hostname === "www.framly.fr") {
			origins.add(`https://${frontend.hostname.replace(/^www\./, "")}`);
		}
	}

	return [...origins];
}

export function isAllowedOrigin(
	origin: string | undefined,
	allowedOrigins: Set<string>,
): boolean {
	if (!origin) {
		return true;
	}

	const normalizedOrigin = normalizeOrigin(origin);
	return normalizedOrigin ? allowedOrigins.has(normalizedOrigin) : false;
}
