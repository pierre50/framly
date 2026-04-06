import { STORAGE_KEYS } from "@framly/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import { getDefaultCookieOptions } from "@/config/cookies";

/**
 * Hook pour gérer les sessions anonymes/authentifiées
 *
 * ✅ Prérequis: @fastify/cookie doit être enregistré dans main.ts:
 * ```typescript
 * await fastify.register(require("@fastify/cookie"));
 * ```
 */
export async function sessionHook(
	request: FastifyRequest,
	reply: FastifyReply,
) {
	let sessionId = request.cookies[STORAGE_KEYS.SESSION_ID];

	if (!sessionId) {
		sessionId = crypto.randomUUID();
		reply.setCookie(
			STORAGE_KEYS.SESSION_ID,
			sessionId,
			getDefaultCookieOptions(request.server.config.NODE_ENV),
		);
	}

	request.sessionId = sessionId;
}
