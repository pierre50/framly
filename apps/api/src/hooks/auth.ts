import type { FastifyReply, FastifyRequest } from "fastify";

function parseJwtClaims(token: string): { iat?: number; exp?: number } {
	const [, payload] = token.split(".");

	if (!payload) {
		return {};
	}

	try {
		const decodedPayload = JSON.parse(
			Buffer.from(payload, "base64url").toString("utf8"),
		) as { iat?: number; exp?: number };

		return {
			iat:
				typeof decodedPayload.iat === "number" ? decodedPayload.iat : undefined,
			exp:
				typeof decodedPayload.exp === "number" ? decodedPayload.exp : undefined,
		};
	} catch {
		return {};
	}
}

/**
 * Hook Hybride : Tente d'identifier l'utilisateur mais ne bloque pas.
 * Utile pour les routes accessibles aux invités (Projects).
 */
export const optionalAuthenticate = async (
	request: FastifyRequest,
	_reply: FastifyReply,
) => {
	const authHeader = request.headers.authorization;

	// Si pas de header, on s'arrête là, request.user reste undefined
	if (!authHeader || !authHeader.startsWith("Bearer ")) {
		return;
	}

	const token = authHeader.slice(7);

	try {
		const {
			data: { user },
			error,
		} = await request.server.supabase.auth.getUser(token);
		const { iat, exp } = parseJwtClaims(token);

		// Si on trouve un user, on le met dans la requête
		if (!error && user) {
			request.user = {
				id: user.id,
				email: user.email ?? "",
				role: "user",
				iat,
				exp,
			};
		}
	} catch (_err) {
		// En mode hybride, on ignore silencieusement les erreurs de token
		request.log.debug("Optional Auth failed: Token invalide");
	}
};

/**
 * Hook Strict : Bloque la requête si pas d'utilisateur valide.
 * Utile pour Profiles, Billing, etc.
 */
export const authenticate = async (
	request: FastifyRequest,
	reply: FastifyReply,
) => {
	// On appelle la logique optionnelle
	await optionalAuthenticate(request, reply);

	// Si après l'appel, l'user n'est toujours pas là -> 401
	if (!request.user?.id) {
		return reply.status(401).send({ error: "Authentification requise" });
	}
};
