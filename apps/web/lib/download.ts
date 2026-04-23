"use client";

import { STORAGE_KEYS } from "@framly/shared";

const API_URL =
	process.env.NEXT_PUBLIC_FASTIFY_API_URL || "http://localhost:3002/api";

async function getDownloadHeaders() {
	const token =
		typeof window !== "undefined"
			? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
			: null;
	const preferredLanguage =
		typeof window !== "undefined"
			? localStorage.getItem(STORAGE_KEYS.PREFERRED_LANGUAGE)
			: null;
	const headers: Record<string, string> = {};

	if (token) headers.Authorization = `Bearer ${token}`;
	if (preferredLanguage === "fr" || preferredLanguage === "en") {
		headers["Accept-Language"] = preferredLanguage;
	}

	return headers;
}

export async function downloadProjectAsset(
	endpoint: string,
	fallbackFileName: string,
): Promise<void> {
	if (typeof document === "undefined" || typeof window === "undefined") return;

	const headers = await getDownloadHeaders();
	const response = await fetch(`${API_URL}${endpoint}`, {
		method: "GET",
		headers,
		credentials: "include",
	});

	if (!response.ok) {
		throw new Error(`Failed to download asset: ${response.status}`);
	}

	const blob = await response.blob();
	const objectUrl = window.URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = objectUrl;
	link.download = fallbackFileName;
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.URL.revokeObjectURL(objectUrl);
}
