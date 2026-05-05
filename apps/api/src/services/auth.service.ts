import type { FastifyInstance } from "fastify";
import { OAuth2Client } from "google-auth-library";
import { BillingService } from "./billing.service";
import { MailService } from "./mail.service";
import { ProfileAudioService } from "./profile-audio.service";
import { ProjectCharacterReferenceService } from "./project-character-reference.service";
import { ProfileService } from "./profile.service";

export class AuthService {
	private profileService: ProfileService;
	private billingService: BillingService;
	private mailService: MailService;
	private profileAudioService: ProfileAudioService;
	private projectCharacterReferenceService: ProjectCharacterReferenceService;
	private googleClient: OAuth2Client;

	constructor(private fastify: FastifyInstance) {
		this.profileService = new ProfileService(fastify);
		this.billingService = new BillingService(fastify);
		this.mailService = new MailService(fastify);
		this.profileAudioService = new ProfileAudioService(fastify);
		this.projectCharacterReferenceService =
			new ProjectCharacterReferenceService(fastify);
		this.googleClient = new OAuth2Client(
			fastify.config.GOOGLE_CLIENT_ID,
			fastify.config.GOOGLE_CLIENT_SECRET,
		);
	}

	async signInWithGoogle(code: string) {
		try {
			// 1. Échanger le code reçu du front contre les tokens Google
			const origin = this.fastify.config.FRONTEND_URL;
			const { tokens } = await this.googleClient.getToken({
				code,
				redirect_uri: `${origin}/auth/session`,
			});

			this.googleClient.setCredentials(tokens);
			if (!tokens.id_token) {
				throw new Error("Google n'a pas renvoyé d'ID token");
			}

			// 2. Récupérer et vérifier l'ID Token
			const ticket = await this.googleClient.verifyIdToken({
				idToken: tokens.id_token,
				audience: this.fastify.config.GOOGLE_CLIENT_ID,
			});

			const payload = ticket.getPayload();
			if (!payload || !payload.email) {
				throw new Error("Impossible de récupérer les infos Google");
			}

			const { email, given_name, family_name, picture } = payload;

			// 3. Récupérer ou Créer l'utilisateur dans Supabase Auth
			// listUsers() ne prend pas de filtre, on le fait en JS
			const { data: userData, error: userError } =
				await this.fastify.supabase.auth.admin.listUsers();

			if (userError) throw userError;

			// On cherche l'utilisateur manuellement dans la liste
			let user = userData?.users?.find((u) => u.email === email);

			if (!user) {
				this.fastify.log.info(
					`Création d'un nouvel utilisateur Google : ${email}`,
				);
				const { data: newUser, error: createError } =
					await this.fastify.supabase.auth.admin.createUser({
						email,
						email_confirm: true,
						user_metadata: {
							full_name: `${given_name} ${family_name}`,
							avatar_url: picture,
						},
					});
				if (createError) throw createError;
				user = newUser.user;
			}

			// 4. Générer le lien de session (Magic Link interne)
			const { data: linkData, error: linkError } =
				await this.fastify.supabase.auth.admin.generateLink({
					type: "magiclink",
					email: email,
				});

			if (linkError || !linkData)
				throw linkError || new Error("Lien de session échoué");

			// 5. Échanger le hash contre une session réelle
			const tokenHash = linkData.properties?.hashed_token;

			if (!tokenHash) throw new Error("Hash de session manquant");

			const { data: sessionData, error: sessionError } =
				await this.fastify.supabaseAuth.auth.verifyOtp({
					token_hash: tokenHash,
					type: "magiclink",
				});

			if (sessionError || !sessionData.session) throw sessionError;

			// 6. Synchroniser le profil
			const userId = user.id;
			await this.fastify.supabase.from("profiles").upsert(
				{
					id: userId,
					first_name: given_name || "Prénom",
					last_name: family_name || "Nom",
					avatar_url: picture,
					updated_at: new Date().toISOString(),
				},
				{ onConflict: "id" },
			);

			const profile = await this.profileService.getByUserId(userId);

			return {
				session: {
					accessToken: sessionData.session.access_token,
					refreshToken: sessionData.session.refresh_token,
					expiresAt: sessionData.session.expires_at,
				},
				profile,
			};
		} catch (error) {
			this.fastify.log.error(error, "Erreur signInWithGoogle");
			const message =
				error instanceof Error ? error.message : "Erreur Auth Google";
			throw new Error(message);
		}
	}

	async signUp(payload: {
		email: string;
		password: string;
		firstName: string;
		lastName: string;
	}) {
		const { email, password, firstName, lastName } = payload;

		const { data: authData, error: authError } =
			await this.fastify.supabaseAuth.auth.signUp({
				email,
				password,
				options: {
					data: { first_name: firstName, last_name: lastName },
				},
			});

		if (authError?.message?.toLowerCase().includes("already registered")) {
			const { data: signInData, error: signInError } =
				await this.fastify.supabaseAuth.auth.signInWithPassword({
					email,
					password,
				});

			if (signInError || !signInData.user || !signInData.session) {
				this.mailService.sendAlreadyRegisteredEmail(email).catch((err) => {
					this.fastify.log.warn(
						`Failed to send already registered email: ${err}`,
					);
				});
				throw Object.assign(
					new Error("Identifiants invalides ou compte déjà existant."),
					{ statusCode: 401 },
				);
			}

			const profile = await this.profileService.getByUserId(signInData.user.id);

			return {
				session: {
					accessToken: signInData.session.access_token,
					refreshToken: signInData.session.refresh_token,
					expiresAt: signInData.session.expires_at,
				},
				profile,
			};
		}

		if (authError) throw authError;
		if (!authData.user || !authData.session)
			throw new Error("Erreur lors de la création de l'utilisateur");

		try {
			const { error: profileError } = await this.fastify.supabase
				.from("profiles")
				.upsert(
					{
						id: authData.user.id,
						first_name: firstName,
						last_name: lastName,
						updated_at: new Date().toISOString(),
					},
					{ onConflict: "id" },
				);

			if (profileError) throw profileError;

			const profile = await this.profileService.getByUserId(authData.user.id);

			this.mailService.sendWelcomeEmail(email, firstName).catch((err) => {
				this.fastify.log.warn(`Failed to send welcome email: ${err}`);
			});

			return {
				session: {
					accessToken: authData.session.access_token,
					refreshToken: authData.session.refresh_token,
					expiresAt: authData.session.expires_at,
				},
				profile,
			};
		} catch (error) {
			this.fastify.log.error(
				error,
				"CRITICAL: Profil fail, rollback de l'user auth",
			);

			await this.fastify.supabase.auth.admin.deleteUser(authData.user.id);

			throw new Error("Échec de la création du profil. Veuillez réessayer.");
		}
	}

	async signIn(payload: { email: string; password: string }) {
		const { email, password } = payload;

		const { data: authData, error: authError } =
			await this.fastify.supabaseAuth.auth.signInWithPassword({
				email,
				password,
			});

		if (authError || !authData.user || !authData.session) {
			this.fastify.log.warn({ email }, "Échec de connexion Supabase Auth");
			throw Object.assign(
				new Error(authError?.message || "Identifiants invalides"),
				{ statusCode: 401 },
			);
		}

		const userId = authData.user.id;

		try {
			const profile = await this.profileService.getByUserId(userId);

			return {
				session: {
					accessToken: authData.session.access_token,
					refreshToken: authData.session.refresh_token,
					expiresAt: authData.session.expires_at,
				},
				profile,
			};
		} catch (_err) {
			this.fastify.log.error(
				{ userId },
				"Utilisateur authentifié mais profil introuvable",
			);
			throw Object.assign(
				new Error("Profil utilisateur incomplet ou inexistant"),
				{ statusCode: 403 },
			);
		}
	}

	async sendResetPasswordEmail(email: string, origin: string) {
		const { error } =
			await this.fastify.supabaseAuth.auth.resetPasswordForEmail(email, {
				redirectTo: `${origin}/auth/session?type=recovery`,
			});

		if (error) throw error;
		return { success: true };
	}

	async sendVerificationEmail(email: string, origin: string) {
		const { error } = await this.fastify.supabaseAuth.auth.signInWithOtp({
			email,
			options: {
				emailRedirectTo: `${origin}/auth/session?type=signup`,
			},
		});

		if (error) throw error;
		return { success: true };
	}

	async updateUserPassword(password: string, userToken: string) {
		const { data, error } =
			await this.fastify.supabase.auth.admin.updateUserById(
				await this.getUserIdFromToken(userToken),
				{ password },
			);

		if (error) throw error;
		return data;
	}

	async exchangeCodeForSession(code: string) {
		const { data, error } =
			await this.fastify.supabaseAuth.auth.exchangeCodeForSession(code);

		if (error) throw error;
		if (!data.session) throw new Error("Aucune session créée");

		return {
			accessToken: data.session.access_token,
			refreshToken: data.session.refresh_token,
		};
	}

	async resetPasswordWithToken(token: string, password: string) {
		const {
			data: { user },
			error: authError,
		} = await this.fastify.supabase.auth.getUser(token);

		if (authError || !user) throw new Error("Lien expiré ou invalide");

		const { error: updateError } =
			await this.fastify.supabase.auth.admin.updateUserById(user.id, {
				password,
			});

		if (updateError) throw updateError;
	}

	async deleteUserFull(userId: string) {
		const { data: profile } = await this.fastify.supabase
			.from("profiles")
			.select("stripe_customer_id, subscription_status")
			.eq("id", userId)
			.single();

		if (
			profile?.stripe_customer_id &&
			profile.subscription_status === "active"
		) {
			await this.billingService.cancelActiveSubscriptions(
				profile.stripe_customer_id,
			);
		}

		await this.fastify.supabase.storage
			.from("project-files")
			.remove([`${userId}/`]);
		await this.profileAudioService.clearUserFolder(userId);
		await this.projectCharacterReferenceService.clearUserFolder(userId);

		const { error } = await this.fastify.supabase.auth.admin.deleteUser(userId);
		if (error) throw error;
	}

	async getUserIdFromToken(token: string) {
		const {
			data: { user },
			error,
		} = await this.fastify.supabase.auth.getUser(token);
		if (error || !user) throw new Error("Jeton invalide ou expiré");
		return user.id;
	}
}
