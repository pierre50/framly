import { randomUUID } from "node:crypto";
import type { ProjectCharacterReferenceImage } from "@framly/shared";
import { API_ERROR_CODES } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { ApiRouteError } from "@/utils/apiErrors";
import { mapToCamel } from "@/utils/mapping";

const PROJECT_CHARACTER_REFERENCE_BUCKET = "project-character-references";

export class ProjectCharacterReferenceService {
	constructor(private fastify: FastifyInstance) {}

	async listByProjectId(
		projectId: string,
		userId: string,
	): Promise<ProjectCharacterReferenceImage[]> {
		const { data, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.select("*")
			.eq("project_id", projectId)
			.eq("user_id", userId)
			.order("created_at", { ascending: true });

		if (error) throw error;

		return Promise.all(
			(data ?? []).map((row) => this.mapReferenceWithPreview(row, userId)),
		);
	}

	async countByProjectCharacter(
		projectId: string,
		userId: string,
		characterId: string,
	): Promise<number> {
		const { count, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.select("id", { count: "exact", head: true })
			.eq("project_id", projectId)
			.eq("user_id", userId)
			.eq("character_id", characterId);

		if (error) throw error;
		return count ?? 0;
	}

	async upload(
		userId: string,
		projectId: string,
		characterId: string,
		file: {
			buffer: Buffer;
			fileName: string;
			mimeType: string;
			sizeBytes: number;
		},
	): Promise<ProjectCharacterReferenceImage> {
		const referenceId = randomUUID();
		const extension = this.getUploadExtension(file.mimeType, file.fileName);
		const storagePath = `${userId}/projects/${projectId}/characters/${characterId}/${referenceId}.${extension}`;

		const { error: uploadError } = await this.fastify.supabase.storage
			.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
			.upload(storagePath, file.buffer, {
				contentType: file.mimeType,
				upsert: true,
			});

		if (uploadError) throw uploadError;

		const { data, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.insert({
				id: referenceId,
				project_id: projectId,
				user_id: userId,
				character_id: characterId,
				file_name: file.fileName,
				storage_path: storagePath,
				mime_type: file.mimeType,
				size_bytes: file.sizeBytes,
			})
			.select("*")
			.single();

		if (error) {
			await this.fastify.supabase.storage
				.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
				.remove([storagePath]);
			throw error;
		}

		return this.mapReferenceWithPreview(data, userId);
	}

	async delete(
		userId: string,
		projectId: string,
		characterId: string,
		referenceImageId: string,
	): Promise<void> {
		const reference = await this.getOwnedReferenceRecord(
			referenceImageId,
			projectId,
			userId,
			characterId,
		);

		const { error: storageError } = await this.fastify.supabase.storage
			.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
			.remove([reference.storage_path]);
		if (storageError) throw storageError;

		const { error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.delete()
			.eq("id", referenceImageId)
			.eq("project_id", projectId)
			.eq("user_id", userId)
			.eq("character_id", characterId);
		if (error) throw error;
	}

	async clearProjectFolder(projectId: string, userId: string): Promise<void> {
		const { data, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.select("storage_path")
			.eq("project_id", projectId)
			.eq("user_id", userId);
		if (error) throw error;

		const paths = (data ?? [])
			.map((row) => row.storage_path)
			.filter(
				(value): value is string =>
					typeof value === "string" && value.length > 0,
			);
		if (paths.length === 0) return;

		const { error: removeError } = await this.fastify.supabase.storage
			.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
			.remove(paths);
		if (removeError) throw removeError;
	}

	async clearUserFolder(userId: string): Promise<void> {
		const { data, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.select("storage_path")
			.eq("user_id", userId);
		if (error) throw error;

		const paths = (data ?? [])
			.map((row) => row.storage_path)
			.filter(
				(value): value is string =>
					typeof value === "string" && value.length > 0,
			);
		if (paths.length === 0) return;

		const { error: removeError } = await this.fastify.supabase.storage
			.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
			.remove(paths);
		if (removeError) throw removeError;
	}

	async createSignedPreviewUrl(storagePath: string): Promise<string | null> {
		const { data, error } = await this.fastify.supabase.storage
			.from(PROJECT_CHARACTER_REFERENCE_BUCKET)
			.createSignedUrl(storagePath, 60 * 60);
		if (error) {
			this.fastify.log.warn(
				{ error, storagePath },
				"Unable to sign project character reference image",
			);
			return null;
		}
		return data.signedUrl;
	}

	private async getOwnedReferenceRecord(
		referenceImageId: string,
		projectId: string,
		userId: string,
		characterId: string,
	) {
		const { data, error } = await this.fastify.supabase
			.from("project_character_reference_images")
			.select("*")
			.eq("id", referenceImageId)
			.eq("project_id", projectId)
			.eq("user_id", userId)
			.eq("character_id", characterId)
			.single();

		if (error || !data) {
			throw new ApiRouteError(
				API_ERROR_CODES.projectCharacterReferenceImageNotFound,
				404,
			);
		}

		return data;
	}

	private async mapReferenceWithPreview(
		row: Record<string, unknown>,
		userId: string,
	): Promise<ProjectCharacterReferenceImage> {
		const mapped = mapToCamel<ProjectCharacterReferenceImage>(row);
		const storagePath =
			typeof mapped.storagePath === "string" ? mapped.storagePath : null;
		const previewUrl = storagePath
			? await this.createSignedPreviewUrl(storagePath)
			: null;

		return {
			...mapped,
			userId,
			previewUrl,
		};
	}

	private getUploadExtension(contentType: string, fileName?: string): string {
		const byMimeType: Record<string, string> = {
			"image/jpeg": "jpg",
			"image/png": "png",
			"image/webp": "webp",
		};
		const mimeExtension = byMimeType[contentType];
		if (mimeExtension) return mimeExtension;

		const nameExtension = fileName?.split(".").pop()?.trim().toLowerCase();
		return nameExtension && /^[a-z0-9]+$/.test(nameExtension)
			? nameExtension
			: "bin";
	}
}
