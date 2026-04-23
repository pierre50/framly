import "fastify";
import "@fastify/jwt";
import "@fastify/cookie";
import "@fastify/multipart";

/**
 * src/types/fastify.d.ts - OVERRIDE CORRECT DE @fastify/jwt
 */

interface EnvConfig {
	BACKEND_URL: string;
	FRONTEND_URL: string;
	SUPABASE_URL: string;
	SUPABASE_ANON_KEY: string;
	SUPABASE_SERVICE_ROLE_KEY: string;
	NODE_ENV: string;
	PORT: string;
	STRIPE_SECRET_KEY: string;
	STRIPE_WEBHOOK_SECRET: string;
	OPENAI_API_KEY: string;
	INSEE_API_KEY: string;
	REDIS_URL: string;
	RESEND_API_KEY: string;
	JWT_SECRET: string;
	COOKIE_SECRET: string;
	TRUST_PROXY: string;
	FAKE_DATA: string;
	ANTHROPIC_API_KEY: string;
	TEXT_PROVIDER: "fal" | "openai" | "anthropic";
	DECOMPOSE_PROVIDER: "fal" | "openai" | "anthropic";
	IMAGE_PROVIDER: "fal" | "openai" | "grok";
	VIDEO_PROVIDER: "fal" | "openai" | "grok";
	AUDIO_PROVIDER: "fal" | "openai" | "kokoro" | "piper" | "grok";
	PEXELS_API_KEY: string;
	GOOGLE_CLIENT_ID: string;
	GOOGLE_CLIENT_SECRET: string;
	FAL_KEY: string;
	REPLICATE_KEY: string;
	XAI_API_KEY: string;
}

/**
 * ✅ Type de l'utilisateur authentifié
 */
interface AuthUser {
	id: string;
	email: string;
	firstName?: string;
	lastName?: string;
	avatarUrl?: string;
	role: "admin" | "user" | "enterprise" | "guest";
	iat?: number;
	exp?: number;
}

// ✅ Override @fastify/jwt AVANT fastify
declare module "@fastify/jwt" {
	interface FastifyJWT {
		user: AuthUser;
	}
}

declare module "fastify" {
	interface FastifyInstance {
		config: EnvConfig;
		supabaseAuth: import("@supabase/supabase-js").SupabaseClient;
		authenticate: (
			request: import("fastify").FastifyRequest,
			reply: import("fastify").FastifyReply,
		) => Promise<void>;
	}

	interface FastifyRequest {
		sessionId: string;
		user: AuthUser;
	}
}

export type { EnvConfig, AuthUser };
