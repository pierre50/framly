import "dotenv/config";
import "@/types/fastify";

import fastifyCookie from "@fastify/cookie";
import cors from "@fastify/cors";
import fastifyEnv from "@fastify/env";
import helmet from "@fastify/helmet";
import fastifyJwt from "@fastify/jwt";
import type { MultipartFile } from "@fastify/multipart";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import { MAX_FILES, MAX_SIZE_BYTES } from "@framly/shared";
import Fastify, {
	type FastifyError,
	type FastifyInstance,
	type FastifyReply,
	type FastifyRequest,
} from "fastify";
import Redis from "ioredis";
import supabasePlugin from "@/plugins/supabase";
import { apiRoutes } from "@/routes/api";
import { initializeProjectQueue } from "@/services/jobs/projectQueue";
import { setupProjectWorker } from "@/services/jobs/projectWorker";
import { getDefaultCookieOptions } from "./config/cookies";
import { envOptions } from "./config/env";
import {
	getAllowedOrigins,
	getTrustedProxyConfig,
	isAllowedOrigin,
} from "./config/security";
import { sessionHook } from "./hooks/session";
import { stripeWebhook } from "./webhooks/stripe.webhook";

// ===== CRÉATION DE L'INSTANCE =====

const fastify: FastifyInstance = Fastify({
	logger: true,
	bodyLimit: 1048576,
	trustProxy: getTrustedProxyConfig(process.env.TRUST_PROXY),
});

// ===== DÉMARRAGE =====

const start = async (): Promise<void> => {
	try {
		await fastify.register(fastifyEnv, envOptions);

		const redis = new Redis(fastify.config.REDIS_URL, {
			maxRetriesPerRequest: null,
		});

		redis.on("error", (err) => {
			fastify.log.error(`Redis Error: ${err.message}`);
		});

		await fastify.register(supabasePlugin);

		await fastify.register(fastifyCookie, {
			secret: fastify.config.COOKIE_SECRET,
			parseOptions: getDefaultCookieOptions(fastify.config.NODE_ENV),
		});

		await fastify.register(helmet, {
			contentSecurityPolicy: {
				directives: {
					defaultSrc: ["'self'"],
					scriptSrc: ["'self'"],
					objectSrc: ["'none'"],
					frameAncestors: ["'none'"],
				},
			},
			referrerPolicy: {
				policy: "strict-origin-when-cross-origin",
			},
			hsts: {
				maxAge: 31536000, // 1 an
				includeSubDomains: true,
				preload: true,
			},
		});

		const allowedOrigins = new Set(
			getAllowedOrigins(fastify.config.FRONTEND_URL),
		);

		await fastify.register(rateLimit, {
			max: 100,
			timeWindow: "1 minute",
			redis,
			skipOnError: false,
		});

		await fastify.register(multipart, {
			limits: {
				fileSize: MAX_SIZE_BYTES,
				files: MAX_FILES,
			},
			onFile: async (fieldData: MultipartFile) => {
				const allowedMimes = [
					"image/jpeg",
					"image/png",
					"image/webp",
					"application/pdf",
					"video/mp4",
					"video/quicktime",
					"video/webm",
				];
				if (!allowedMimes.includes(fieldData.mimetype)) {
					throw new Error("Type de fichier non autorisé");
				}
			},
		});

		await fastify.register(cors, {
			origin:
				fastify.config.NODE_ENV === "production"
					? (origin, callback) => {
							callback(null, isAllowedOrigin(origin, allowedOrigins));
						}
					: true,
			methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
			allowedHeaders: ["Content-Type", "Authorization"],
			credentials: true,
		});

		await fastify.register(fastifyJwt, {
			secret: fastify.config.JWT_SECRET,
			sign: {
				expiresIn: "7d",
			},
		});

		// ===== GESTION DES ERREURS =====
		fastify.setErrorHandler(
			(error: FastifyError, _request: FastifyRequest, reply: FastifyReply) => {
				fastify.log.error(error);

				if (error.code === "FST_REQ_FILE_TOO_LARGE") {
					return reply.status(413).send({
						error: "Payload Too Large",
						message: "Le fichier est trop volumineux (max 10Mo)",
					});
				}

				const statusCode = error.statusCode || 500;
				reply.status(statusCode).send({
					error: statusCode === 500 ? "Internal Server Error" : error.name,
					message: statusCode === 500 ? "Erreur serveur" : error.message,
				});
			},
		);

		// ===== ROUTES =====

		// Health check
		fastify.get(
			"/health",
			{
				config: {
					rateLimit: false,
				},
			},
			async () => ({
				status: "OK",
				timestamp: new Date().toISOString(),
			}),
		);

		// API routes
		await fastify.register(stripeWebhook, { prefix: "/api/webhooks" });
		await fastify.register(
			async (scoped) => {
				scoped.addHook("preHandler", sessionHook);
				await scoped.register(apiRoutes);
			},
			{ prefix: "/api" },
		);

		// ===== JOBS & WORKERS =====

		// Initialiser les files d'attente
		initializeProjectQueue(fastify);

		// Démarrer le worker de génération vidéo
		try {
			await setupProjectWorker(fastify);
			console.log("✅ Project worker started");
		} catch (err) {
			fastify.log.warn(
				{ err },
				"⚠️ Project worker failed to start (Redis unavailable?)",
			);
		}

		// ===== DÉMARRAGE =====

		const port = Number(fastify.config.PORT) || 3002;
		await fastify.listen({ port, host: "0.0.0.0" });

		console.log(`🚀 API Framly lancée sur le port ${port}`);
		console.log(`   📍 Backend: ${fastify.config.BACKEND_URL}`);
		console.log(`   🌐 Frontend: ${fastify.config.FRONTEND_URL}`);
		console.log(`   🔒 Environment: ${fastify.config.NODE_ENV}`);
	} catch (err) {
		fastify.log.error(err);
		process.exit(1);
	}
};

start();
