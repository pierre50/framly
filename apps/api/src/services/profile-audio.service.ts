import path from "node:path";
import { randomUUID } from "node:crypto";
import type { ProfileAudioTrack } from "@framly/shared";
import { API_ERROR_CODES } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import { measureAudioDuration } from "./project/narrationCalibration.service";
import { ApiRouteError } from "@/utils/apiErrors";
import { mapToCamel } from "@/utils/mapping";

const PROFILE_AUDIO_BUCKET = "profile-audio";

export class ProfileAudioService {
	constructor(private fastify: FastifyInstance) {}

	async listByUserId(userId: string): Promise<ProfileAudioTrack[]> {
		const { data, error } = await this.fastify.supabase
			.from("profile_audio_tracks")
			.select("*")
			.eq("user_id", userId)
			.order("created_at", { ascending: false });

		if (error) throw error;

		return Promise.all(
			(data ?? []).map(async (row) => this.mapTrackWithPreview(row, userId)),
		);
	}

	async upload(
		userId: string,
		file: {
			buffer: Buffer;
			fileName: string;
			mimeType: string;
			sizeBytes: number;
		},
	): Promise<ProfileAudioTrack> {
		const trackId = randomUUID();
		const extension = this.getUploadExtension(file.mimeType, file.fileName);
		const storagePath = `${userId}/audio-tracks/${trackId}.${extension}`;
		const label = this.buildLabel(file.fileName);
		const durationSeconds = await this.safeMeasureDuration(file.buffer);

		const { error: uploadError } = await this.fastify.supabase.storage
			.from(PROFILE_AUDIO_BUCKET)
			.upload(storagePath, file.buffer, {
				contentType: file.mimeType,
				upsert: true,
			});

		if (uploadError) throw uploadError;

		const { data, error } = await this.fastify.supabase
			.from("profile_audio_tracks")
			.insert({
				id: trackId,
				user_id: userId,
				label,
				file_name: file.fileName,
				storage_path: storagePath,
				mime_type: file.mimeType,
				size_bytes: file.sizeBytes,
				duration_seconds: durationSeconds,
			})
			.select("*")
			.single();

		if (error) {
			await this.fastify.supabase.storage
				.from(PROFILE_AUDIO_BUCKET)
				.remove([storagePath]);
			throw error;
		}

		return this.mapTrackWithPreview(data, userId);
	}

	async delete(userId: string, trackId: string): Promise<void> {
		const track = await this.getOwnedTrackRecord(trackId, userId);

		const { error: storageError } = await this.fastify.supabase.storage
			.from(PROFILE_AUDIO_BUCKET)
			.remove([track.storage_path]);
		if (storageError) throw storageError;

		const { error } = await this.fastify.supabase
			.from("profile_audio_tracks")
			.delete()
			.eq("id", trackId)
			.eq("user_id", userId);
		if (error) throw error;
	}

	async getOwnedTrack(trackId: string, userId: string): Promise<ProfileAudioTrack> {
		const row = await this.getOwnedTrackRecord(trackId, userId);
		return this.mapTrackWithPreview(row, userId);
	}

	async clearUserFolder(userId: string): Promise<void> {
		const { data, error } = await this.fastify.supabase
			.from("profile_audio_tracks")
			.select("storage_path")
			.eq("user_id", userId);
		if (error) throw error;
		const paths = (data ?? [])
			.map((row) => row.storage_path)
			.filter((value): value is string => typeof value === "string" && value.length > 0);
		if (paths.length === 0) return;
		const { error: removeError } = await this.fastify.supabase.storage
			.from(PROFILE_AUDIO_BUCKET)
			.remove(paths);
		if (removeError) throw removeError;
	}

	async createSignedPreviewUrl(storagePath: string): Promise<string | null> {
		const { data, error } = await this.fastify.supabase.storage
			.from(PROFILE_AUDIO_BUCKET)
			.createSignedUrl(storagePath, 60 * 60);
		if (error) {
			this.fastify.log.warn({ error, storagePath }, "Unable to sign profile audio");
			return null;
		}
		return data.signedUrl;
	}

	private async getOwnedTrackRecord(trackId: string, userId: string) {
		const { data, error } = await this.fastify.supabase
			.from("profile_audio_tracks")
			.select("*")
			.eq("id", trackId)
			.eq("user_id", userId)
			.single();

		if (error || !data) {
			throw new ApiRouteError(API_ERROR_CODES.profileAudioTrackNotFound, 404);
		}

		return data;
	}

	private async mapTrackWithPreview(
		row: Record<string, unknown>,
		userId: string,
	): Promise<ProfileAudioTrack> {
		const mapped = mapToCamel<ProfileAudioTrack>(row);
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

	private buildLabel(fileName: string) {
		const parsed = path.parse(fileName);
		const label = parsed.name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
		return label.length > 0 ? label.slice(0, 80) : "Track";
	}

	private getUploadExtension(contentType: string, fileName?: string): string {
		const byMimeType: Record<string, string> = {
			"audio/mpeg": "mp3",
			"audio/mp3": "mp3",
			"audio/wav": "wav",
			"audio/x-wav": "wav",
			"audio/mp4": "m4a",
			"audio/x-m4a": "m4a",
			"audio/aac": "aac",
			"audio/ogg": "ogg",
		};
		const mimeExtension = byMimeType[contentType];
		if (mimeExtension) return mimeExtension;

		const nameExtension = fileName?.split(".").pop()?.trim().toLowerCase();
		return nameExtension && /^[a-z0-9]+$/.test(nameExtension)
			? nameExtension
			: "bin";
	}

	private async safeMeasureDuration(buffer: Buffer): Promise<number | null> {
		try {
			const value = await measureAudioDuration(buffer);
			return Number.isFinite(value) ? Number(value.toFixed(2)) : null;
		} catch (error) {
			this.fastify.log.warn({ error }, "Unable to measure profile audio duration");
			return null;
		}
	}
}
