import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fp from "fastify-plugin";

declare module "fastify" {
	interface FastifyInstance {
		supabase: SupabaseClient;
	}
}

export default fp(async (fastify) => {
	const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = fastify.config;

	const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
		auth: {
			flowType: "implicit",
			autoRefreshToken: false,
			persistSession: false,
			detectSessionInUrl: false,
		},
	});

	fastify.decorate("supabase", supabase);
});
