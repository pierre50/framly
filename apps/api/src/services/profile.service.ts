import type { UserProfile } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { mapToCamel } from "@/utils/mapping";

export class ProfileService {
	constructor(private fastify: FastifyInstance) {}

	async getByUserId(userId: string): Promise<UserProfile> {
		const [profileResult, authResult] = await Promise.all([
			this.fastify.supabase.from("profiles").select("*").eq("id", userId).single(),
			this.fastify.supabase.auth.admin.getUserById(userId),
		]);

		if (profileResult.error) {
			this.fastify.log.error(profileResult.error, `Erreur profil ID ${userId}`);
			throw profileResult.error;
		}

		if (authResult.error || !authResult.data.user) {
			this.fastify.log.error(authResult.error, `Erreur auth ID ${userId}`);
			throw new Error("Utilisateur non trouvé dans Auth");
		}

		return mapToCamel<UserProfile>({
			...profileResult.data,
			email: authResult.data.user.email,
		});
	}

	async update(
		userId: string,
		updates: Pick<
			UserProfile,
			"firstName" | "lastName" | "phone" | "preferredLanguage"
		>,
	): Promise<UserProfile> {
		const { data, error } = await this.fastify.supabase
			.from("profiles")
			.update({
				first_name: updates.firstName,
				last_name: updates.lastName,
				phone: updates.phone,
				preferred_language: updates.preferredLanguage,
				updated_at: new Date().toISOString(),
			})
			.eq("id", userId)
			.select()
			.single();

		if (error) {
			this.fastify.log.error(error, `Erreur update profil ID ${userId}`);
			throw error;
		}

		return mapToCamel<UserProfile>(data);
	}

	async updatePassword(
		userId: string,
		currentPassword: string,
		newPassword: string,
	): Promise<{ success: true }> {
		const {
			data: { user },
			error: userError,
		} = await this.fastify.supabase.auth.admin.getUserById(userId);

		if (userError || !user?.email) {
			throw new Error("Utilisateur introuvable");
		}

		const { error: signInError } =
			await this.fastify.supabaseAuth.auth.signInWithPassword({
				email: user.email,
				password: currentPassword,
			});

		if (signInError) {
			throw Object.assign(new Error("Mot de passe actuel incorrect"), {
				statusCode: 401,
			});
		}

		const { error: updateError } =
			await this.fastify.supabase.auth.admin.updateUserById(userId, {
				password: newPassword,
			});

		if (updateError) throw updateError;

		return { success: true };
	}
}
