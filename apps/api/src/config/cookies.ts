import type { CookieSerializeOptions } from "@fastify/cookie";

export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 jours

export const DEFAULT_COOKIE_OPTIONS: CookieSerializeOptions = {
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "strict",
	path: "/",
	maxAge: SESSION_COOKIE_MAX_AGE,
};
