import { STORAGE_KEYS } from "@framly/shared";

const API_URL =
	process.env.NEXT_PUBLIC_FASTIFY_API_URL || "http://localhost:3002/api";

interface ApiRequestOptions {
	signal?: AbortSignal;
}

async function getAuthHeaders(isFormData = false, hasBody = false) {
	const token =
		typeof window !== "undefined"
			? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
			: null;
	const preferredLanguage =
		typeof window !== "undefined"
			? localStorage.getItem(STORAGE_KEYS.PREFERRED_LANGUAGE)
			: null;
	const headers: Record<string, string> = {};

	if (token) headers["Authorization"] = `Bearer ${token}`;
	if (preferredLanguage === "fr" || preferredLanguage === "en") {
		headers["Accept-Language"] = preferredLanguage;
	}
	if (!isFormData && hasBody) headers["Content-Type"] = "application/json";

	return headers;
}

async function handleResponse(res: Response) {
	if (!res.ok) {
		if (res.status === 401 && typeof window !== "undefined") {
			const { pathname } = window.location;
			if (pathname === "/" || pathname === "/login" || pathname === "/signup") {
				let errorMessage = "Identifiants invalides";
				try {
					const errorData = await res.json();
					errorMessage = errorData.message || errorMessage;
				} catch {
					// Ignore malformed error payloads and keep the fallback message.
				}
				throw new Error(errorMessage);
			}
			localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
			window.location.href = `/login?next=${encodeURIComponent(pathname)}`;
			return;
		}
		let errorMessage = "Une erreur est survenue";
		let errorCode: string | undefined;
		try {
			const errorData = await res.json();
			errorMessage = errorData.message || errorData.error || errorMessage;
			errorCode =
				typeof errorData.code === "string" ? errorData.code : undefined;
		} catch {
			// Ignore malformed error payloads and keep the fallback message.
		}
		const error = new Error(errorMessage) as Error & { code?: string };
		error.code = errorCode;
		throw error;
	}

	if (res.status === 204) return null;

	const contentType = res.headers.get("content-type");
	if (
		contentType &&
		(contentType.includes("application/pdf") || contentType.includes("image/"))
	) {
		return res.blob();
	}

	return res.json();
}

export const apiClient = {
	async get(endpoint: string) {
		const headers = await getAuthHeaders();
		const isAbsolute =
			endpoint.startsWith("http") || endpoint.startsWith("blob:");
		const finalUrl = isAbsolute ? endpoint : `${API_URL}${endpoint}`;
		const res = await fetch(finalUrl, {
			method: "GET",
			headers,
			credentials: "include",
		});
		return handleResponse(res);
	},

	async post(
		endpoint: string,
		data: Record<string, unknown> | FormData = {},
		isFormData = false,
		customHeaders: Record<string, string> = {},
		options: ApiRequestOptions = {},
	) {
		const defaultHeaders = await getAuthHeaders(isFormData, !isFormData);
		const res = await fetch(`${API_URL}${endpoint}`, {
			method: "POST",
			headers: { ...defaultHeaders, ...customHeaders },
			credentials: "include",
			body: isFormData ? (data as FormData) : JSON.stringify(data),
			signal: options.signal,
		});
		return handleResponse(res);
	},

	async patch(endpoint: string, data: Record<string, unknown>) {
		const headers = await getAuthHeaders(false, true);
		const res = await fetch(`${API_URL}${endpoint}`, {
			method: "PATCH",
			headers,
			credentials: "include",
			body: JSON.stringify(data),
		});
		return handleResponse(res);
	},

	async delete(endpoint: string) {
		const headers = await getAuthHeaders();
		const finalUrl = endpoint.startsWith("http")
			? endpoint
			: `${API_URL}${endpoint}`;
		const res = await fetch(finalUrl, {
			method: "DELETE",
			headers,
			credentials: "include",
		});
		return handleResponse(res);
	},
};
