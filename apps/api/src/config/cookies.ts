import type { CookieSerializeOptions } from "@fastify/cookie";

export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 jours

export function getDefaultCookieOptions(
	nodeEnv: string,
): CookieSerializeOptions {
	return {
		httpOnly: true,
		secure: nodeEnv === "production",
		sameSite: "strict",
		path: "/",
		maxAge: SESSION_COOKIE_MAX_AGE,
	};
}
